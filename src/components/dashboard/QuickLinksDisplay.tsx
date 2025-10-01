import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Copy, Check, ExternalLink, Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminImpersonation } from "@/hooks/useAdminImpersonation";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { config } from "@/lib/config";

interface ReviewLinkData {
  id: string;
  link_id: string;
  name: string;
  google_review_url: string;
  full_url: string;
  created_at: string;
}

interface QuickLinksDisplayProps {
  onCreateNew: () => void;
}

const QuickLinksDisplay = ({ onCreateNew }: QuickLinksDisplayProps) => {
  const [links, setLinks] = useState<ReviewLinkData[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  
  const { user } = useAuth();
  const { impersonatedUserId, isImpersonating } = useAdminImpersonation();
  const { toast } = useToast();

  // Use impersonated user ID if admin is impersonating, otherwise use current user
  const targetUserId = isImpersonating ? impersonatedUserId : user?.id;

  useEffect(() => {
    if (targetUserId) {
      fetchRecentLinks();
    }
  }, [targetUserId]);

  const fetchRecentLinks = async () => {
    try {
      const { data: linksData, error } = await supabase
        .from('review_links')
        .select('*')
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) throw error;

      const linksWithUrls = linksData.map(link => ({
        ...link,
        full_url: `${config.baseUrl}/rate/${link.link_id}`
      }));

      setLinks(linksWithUrls);
    } catch (error) {
      console.error('Error fetching links:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async (fullUrl: string, linkId: string) => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLinkId(linkId);
      toast({
        title: "Link copied!",
        description: "The review link has been copied to your clipboard.",
      });
      setTimeout(() => setCopiedLinkId(null), 2000);
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Please copy the link manually.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return null;
  }

  if (links.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">No review links generated yet</p>
            <Button onClick={onCreateNew} variant="hero" size="lg" className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Create Your First Review Link
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Get the most recent link
  const latestLink = links[0];

  return (
    <Card className="bg-card border-0">
      <CardContent className="p-6">
        <div className="text-center space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">Your Review Link</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Share this link with your customers to collect reviews
            </p>
          </div>
          
          <div className="space-y-4">
            <Button
              variant="hero"
              size="lg"
              onClick={() => handleCopyLink(latestLink.full_url, latestLink.id)}
              className="w-full h-12 text-lg font-semibold flex items-center gap-3"
            >
              {copiedLinkId === latestLink.id ? (
                <>
                  <Check className="h-5 w-5" />
                  Link Copied!
                </>
              ) : (
                <>
                  <Copy className="h-5 w-5" />
                  Copy Review Link
                </>
              )}
            </Button>
            
            <div className="text-xs text-muted-foreground font-mono bg-muted p-2 rounded break-all">
              {latestLink.full_url}
            </div>
          </div>
          
          <div className="pt-2 border-t">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onCreateNew}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create New Link
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default QuickLinksDisplay;