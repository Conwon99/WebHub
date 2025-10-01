import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { 
  Globe, 
  Plus, 
  Trash2, 
  Edit, 
  Save, 
  X,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface CorsOrigin {
  id: string;
  origin_url: string;
  is_active: boolean;
  description: string;
  created_at: string;
}

const CorsSettingsPanel = () => {
  const { toast } = useToast();
  const [origins, setOrigins] = useState<CorsOrigin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newOrigin, setNewOrigin] = useState({
    origin_url: '',
    description: ''
  });
  const [editOrigin, setEditOrigin] = useState({
    origin_url: '',
    description: ''
  });

  // Fetch CORS origins
  const fetchOrigins = async () => {
    try {
      const { data, error } = await supabase
        .from('cors_settings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrigins(data || []);
    } catch (error) {
      console.error('Error fetching CORS origins:', error);
      toast({
        title: "Error",
        description: "Failed to fetch CORS settings.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Add new origin
  const handleAddOrigin = async () => {
    if (!newOrigin.origin_url.trim()) {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid origin URL.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('cors_settings')
        .insert({
          origin_url: newOrigin.origin_url.trim(),
          description: newOrigin.description.trim() || null,
          is_active: true
        });

      if (error) throw error;

      toast({
        title: "Origin Added",
        description: "New CORS origin has been added successfully.",
      });

      setNewOrigin({ origin_url: '', description: '' });
      setIsAdding(false);
      fetchOrigins();
    } catch (error: any) {
      console.error('Error adding origin:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add CORS origin.",
        variant: "destructive",
      });
    }
  };

  // Update origin
  const handleUpdateOrigin = async (id: string) => {
    try {
      const { error } = await supabase
        .from('cors_settings')
        .update({
          origin_url: editOrigin.origin_url.trim(),
          description: editOrigin.description.trim() || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Origin Updated",
        description: "CORS origin has been updated successfully.",
      });

      setEditingId(null);
      fetchOrigins();
    } catch (error: any) {
      console.error('Error updating origin:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update CORS origin.",
        variant: "destructive",
      });
    }
  };

  // Toggle origin active status
  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('cors_settings')
        .update({ 
          is_active: !isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Status Updated",
        description: `Origin ${!isActive ? 'enabled' : 'disabled'} successfully.`,
      });

      fetchOrigins();
    } catch (error: any) {
      console.error('Error toggling origin:', error);
      toast({
        title: "Error",
        description: "Failed to update origin status.",
        variant: "destructive",
      });
    }
  };

  // Delete origin
  const handleDeleteOrigin = async (id: string) => {
    if (!confirm('Are you sure you want to delete this CORS origin?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('cors_settings')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Origin Deleted",
        description: "CORS origin has been deleted successfully.",
      });

      fetchOrigins();
    } catch (error: any) {
      console.error('Error deleting origin:', error);
      toast({
        title: "Error",
        description: "Failed to delete CORS origin.",
        variant: "destructive",
      });
    }
  };

  // Start editing
  const startEditing = (origin: CorsOrigin) => {
    setEditingId(origin.id);
    setEditOrigin({
      origin_url: origin.origin_url,
      description: origin.description
    });
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingId(null);
    setEditOrigin({ origin_url: '', description: '' });
  };

  useEffect(() => {
    fetchOrigins();
  }, []);

  return (
    <div className="space-y-6">
      <Card className="shadow-card border-0">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-inter-display font-bold">CORS Settings</CardTitle>
              <p className="text-muted-foreground font-inter font-bold">
                Manage allowed origins for API requests
              </p>
            </div>
            <Button 
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Origin
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Add new origin form */}
          {isAdding && (
            <Card className="mb-6 p-4 border-dashed">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-origin-url">Origin URL</Label>
                    <Input
                      id="new-origin-url"
                      placeholder="https://example.com"
                      value={newOrigin.origin_url}
                      onChange={(e) => setNewOrigin(prev => ({ ...prev, origin_url: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-description">Description (Optional)</Label>
                    <Input
                      id="new-description"
                      placeholder="Website description"
                      value={newOrigin.description}
                      onChange={(e) => setNewOrigin(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleAddOrigin}>Add Origin</Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setIsAdding(false);
                      setNewOrigin({ origin_url: '', description: '' });
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Origins list */}
          <div className="space-y-3">
            {isLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto"></div>
                <p className="text-muted-foreground mt-2">Loading CORS settings...</p>
              </div>
            ) : origins.length === 0 ? (
              <div className="text-center py-8">
                <Globe className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No CORS origins configured</p>
              </div>
            ) : (
              origins.map((origin) => (
                <Card key={origin.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={origin.is_active}
                          onCheckedChange={() => handleToggleActive(origin.id, origin.is_active)}
                        />
                        <Badge variant={origin.is_active ? "default" : "secondary"}>
                          {origin.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      
                      <div className="flex-1">
                        {editingId === origin.id ? (
                          <div className="flex items-center gap-2">
                            <Input
                              value={editOrigin.origin_url}
                              onChange={(e) => setEditOrigin(prev => ({ ...prev, origin_url: e.target.value }))}
                              className="font-mono text-sm"
                            />
                            <Input
                              value={editOrigin.description}
                              onChange={(e) => setEditOrigin(prev => ({ ...prev, description: e.target.value }))}
                              placeholder="Description"
                              className="text-sm"
                            />
                            <Button
                              size="sm"
                              onClick={() => handleUpdateOrigin(origin.id)}
                            >
                              <Save className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={cancelEditing}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <div>
                            <p className="font-mono text-sm font-medium">{origin.origin_url}</p>
                            {origin.description && (
                              <p className="text-sm text-muted-foreground">{origin.description}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {editingId !== origin.id && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => startEditing(origin)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteOrigin(origin.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Info box */}
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-900">CORS Configuration</h4>
                <p className="text-sm text-blue-700 mt-1">
                  These origins are allowed to make requests to your tracking API. 
                  Only add trusted domains to prevent unauthorized access.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CorsSettingsPanel;

