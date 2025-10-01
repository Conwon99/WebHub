import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Activity, 
  Users, 
  Globe, 
  Settings,
  RefreshCw,
  Eye,
  Copy,
  Calendar,
  MessageSquare,
  MousePointer,
  Key,
  CheckCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface WebsiteMetrics {
  id: string;
  name: string;
  url: string;
  totalVisitors: number;
  totalClicks: number;
  todayVisitors: number;
  todayClicks: number;
  lastUpdated: string;
  status: 'active' | 'inactive' | 'error';
}

interface RealTimeActivity {
  id: string;
  website_id: string;
  type: 'visit' | 'messenger_click';
  timestamp: string;
  url: string;
  session_id: string;
  messenger_type?: 'whatsapp' | 'facebook';
  is_new_visitor?: boolean;
  referrer?: string;
}

const WebsiteMonitoringPanel = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [websites, setWebsites] = useState<WebsiteMetrics[]>([
    {
      id: '1',
      name: 'Main Website',
      url: 'https://example.com',
      totalVisitors: 1247,
      totalClicks: 3421,
      todayVisitors: 89,
      todayClicks: 234,
      lastUpdated: new Date().toISOString(),
      status: 'active'
    },
    {
      id: '2',
      name: 'Landing Page',
      url: 'https://landing.example.com',
      totalVisitors: 456,
      totalClicks: 1234,
      todayVisitors: 23,
      todayClicks: 67,
      lastUpdated: new Date().toISOString(),
      status: 'active'
    }
  ]);

  const [realTimeActivity, setRealTimeActivity] = useState<RealTimeActivity[]>([
    {
      id: '1',
      websiteId: '1',
      type: 'page_view',
      timestamp: new Date(Date.now() - 30000).toISOString(),
      page: '/home',
      userAgent: 'Chrome/120.0.0.0',
      location: 'New York, US'
    },
    {
      id: '2',
      websiteId: '1',
      type: 'click',
      timestamp: new Date(Date.now() - 45000).toISOString(),
      page: '/products',
      userAgent: 'Safari/17.1',
      location: 'London, UK'
    },
    {
      id: '3',
      websiteId: '2',
      type: 'session_start',
      timestamp: new Date(Date.now() - 60000).toISOString(),
      page: '/',
      userAgent: 'Firefox/121.0',
      location: 'Tokyo, Japan'
    }
  ]);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [timeFilter, setTimeFilter] = useState<'daily' | 'weekly' | 'monthly' | 'all'>('all');
  const [stats, setStats] = useState({
    websiteVisits: 0,
    facebookClicks: 0,
    whatsappClicks: 0
  });
  const [userWebsiteId, setUserWebsiteId] = useState('');

  // Fetch user's website ID on component mount
  useEffect(() => {
    fetchUserWebsiteId();
  }, []);

  const fetchUserWebsiteId = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('website_id')
        .eq('user_id', user.id)
        .single();
        
      if (!error && data?.website_id) {
        setUserWebsiteId(data.website_id);
      } else {
        setUserWebsiteId('chris-van-services'); // Fallback for testing
      }
    } catch (error) {
      console.error('Error fetching user website ID:', error);
      setUserWebsiteId('chris-van-services'); // Fallback for testing
    }
  };


  // Fetch real data from database
  const fetchStats = async () => {
    if (!userWebsiteId) return;

    try {
      const dateRange = getDateRange(timeFilter);
      
      // Use the website_id from the user's profile, fallback to hardcoded value
      const websiteId = userWebsiteId || 'chris-van-services';
      
      // Fetch analytics data using the correct website_id
      const { data: analyticsData, error: statsError } = await supabase
        .from('analytics')
        .select('*')
        .eq('website_id', websiteId)
        .gte('created_at', dateRange.start)
        .lte('created_at', dateRange.end);


      if (statsError) {
        console.error('Stats error:', statsError);
        throw statsError;
      }


      // Calculate totals from analytics data
      const totals = analyticsData?.reduce((acc, record) => {
        if (record.event_type === 'visit') {
          acc.websiteVisits += 1;
        } else if (record.event_type === 'facebook_messenger_click') {
          acc.facebookClicks += 1;
        } else if (record.event_type === 'whatsapp_click') {
          acc.whatsappClicks += 1;
        } else if (record.event_type === 'messenger_click') {
          // Handle legacy messenger_click events with type in event_data
          const eventData = record.event_data;
          if (eventData?.messenger?.type === 'whatsapp') {
            acc.whatsappClicks += 1;
          } else if (eventData?.messenger?.type === 'facebook') {
            acc.facebookClicks += 1;
          }
        }
        return acc;
      }, { websiteVisits: 0, facebookClicks: 0, whatsappClicks: 0 }) || 
      { websiteVisits: 0, facebookClicks: 0, whatsappClicks: 0 };

      setStats(totals);

    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchRealTimeActivity = async () => {
    if (!userWebsiteId) return;

    try {
      // Use the website_id from the user's profile, fallback to hardcoded value
      const websiteId = userWebsiteId || 'chris-van-services';
      
      // Fetch recent analytics data
      const { data: analyticsData, error: analyticsError } = await supabase
        .from('analytics')
        .select('*')
        .eq('website_id', websiteId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (analyticsError) throw analyticsError;

      // Format activities from analytics data
      const activities: RealTimeActivity[] = (analyticsData || []).map(record => {
        const eventData = record.event_data || {};
        
        if (record.event_type === 'visit') {
          return {
            id: record.id.toString(),
            website_id: record.website_id,
            type: 'visit' as const,
            timestamp: record.created_at,
            url: record.url || '',
            session_id: record.session_id,
            is_new_visitor: eventData.visit?.isNewVisitor || false,
            referrer: record.referrer
          };
        } else if (record.event_type === 'facebook_messenger_click') {
          return {
            id: record.id.toString(),
            website_id: record.website_id,
            type: 'messenger_click' as const,
            timestamp: record.created_at,
            url: record.url || '',
            session_id: record.session_id,
            messenger_type: 'facebook'
          };
        } else if (record.event_type === 'whatsapp_click') {
          return {
            id: record.id.toString(),
            website_id: record.website_id,
            type: 'messenger_click' as const,
            timestamp: record.created_at,
            url: record.url || '',
            session_id: record.session_id,
            messenger_type: 'whatsapp'
          };
        } else if (record.event_type === 'messenger_click') {
          // Handle legacy messenger_click events
          return {
            id: record.id.toString(),
            website_id: record.website_id,
            type: 'messenger_click' as const,
            timestamp: record.created_at,
            url: record.url || '',
            session_id: record.session_id,
            messenger_type: eventData.messenger?.type
          };
        }
        return null;
      }).filter(Boolean) as RealTimeActivity[];

      setRealTimeActivity(activities);

    } catch (error) {
      console.error('Error fetching real-time activity:', error);
    }
  };

  const getDateRange = (filter: string) => {
    const now = new Date();
    const start = new Date();

    switch (filter) {
      case 'daily':
        start.setDate(now.getDate() - 1);
        break;
      case 'weekly':
        start.setDate(now.getDate() - 7);
        break;
      case 'monthly':
        start.setMonth(now.getMonth() - 1);
        break;
      case 'all':
        start.setFullYear(2020); // Go back to 2020 to get all data
        break;
    }

    return {
      start: start.toISOString(),
      end: now.toISOString()
    };
  };

  // Fetch data when website ID is available and time filter changes
  useEffect(() => {
    if (userWebsiteId) {
      fetchStats();
      fetchRealTimeActivity();
    }
  }, [userWebsiteId, timeFilter]);

  // Set up real-time subscription
  useEffect(() => {
    if (!userWebsiteId) return;

    const websiteId = userWebsiteId || 'chris-van-services';

    const subscription = supabase
      .channel('tracking_events')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'analytics' },
        (payload) => {
          // Only update if the event is for our website_id
          if (payload.new.website_id === websiteId) {
            fetchStats();
            fetchRealTimeActivity();
          }
        }
      )
      .subscribe();

    return () => subscription.unsubscribe();
  }, [userWebsiteId]);


  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to Clipboard",
      description: `${label} has been copied to your clipboard.`,
    });
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([fetchStats(), fetchRealTimeActivity()]);
      toast({
        title: "Data Refreshed",
        description: "Website metrics have been updated.",
      });
    } catch (error) {
      toast({
        title: "Refresh Failed",
        description: "Failed to refresh data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-yellow-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getActivityIcon = (type: string, messengerType?: string) => {
    switch (type) {
      case 'visit': return <Eye className="h-4 w-4 text-blue-500" />;
      case 'messenger_click': 
        return messengerType === 'whatsapp' 
          ? <MessageSquare className="h-4 w-4 text-green-500" />
          : <MessageSquare className="h-4 w-4 text-blue-500" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const getActivityText = (type: string, messengerType?: string) => {
    switch (type) {
      case 'visit': return 'Website Visit';
      case 'messenger_click': 
        return messengerType === 'whatsapp' 
          ? 'WhatsApp Click'
          : 'Facebook Click';
      default: return 'Activity';
    }
  };

  const totalWebsiteVisits = stats.websiteVisits;
  const totalFacebookClicks = stats.facebookClicks;
  const totalWhatsAppClicks = stats.whatsappClicks;

  return (
    <div className="space-y-6">
      {/* Website ID Status */}
      {!userWebsiteId && (
        <Card className="shadow-card border-0">
          <CardHeader>
            <CardTitle className="text-xl font-inter-display font-bold">Website ID Required</CardTitle>
            <p className="text-muted-foreground font-inter font-bold">
              Please set your website ID in Settings to view analytics data
            </p>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">
                  Go to Settings → Website Tracking ID → Enter your website ID (e.g., chris-van-services)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}


      {/* Time Filter */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Time Period:</span>
        </div>
        <div className="flex gap-2">
          <Button
            variant={timeFilter === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTimeFilter('all')}
          >
            All Time
          </Button>
          <Button
            variant={timeFilter === 'daily' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTimeFilter('daily')}
          >
            Daily
          </Button>
          <Button
            variant={timeFilter === 'weekly' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTimeFilter('weekly')}
          >
            Weekly
          </Button>
          <Button
            variant={timeFilter === 'monthly' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTimeFilter('monthly')}
          >
            Monthly
          </Button>
        </div>
      </div>

      {/* Overview Cards - Only show when website ID is available */}
      {userWebsiteId && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="bg-muted border border-gray-600 relative overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-3 bg-blue-500"></div>
          <CardHeader className="pl-6 pr-4 pt-4 pb-2">
            <CardTitle className="text-sm font-medium font-inter font-medium text-gray-200">Website Visits</CardTitle>
          </CardHeader>
          <CardContent className="pl-6 pr-4 pb-4">
            <div className="text-4xl font-bold font-inter font-bold text-white">
              {totalWebsiteVisits.toLocaleString()}
            </div>
          </CardContent>
          <Globe className="h-16 w-16 text-blue-500 absolute bottom-4 right-4" />
        </Card>

        <Card className="bg-muted border border-gray-600 relative overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-3 bg-blue-400"></div>
          <CardHeader className="pl-6 pr-4 pt-4 pb-2">
            <CardTitle className="text-sm font-medium font-inter font-medium text-white">Facebook Messenger Clicks</CardTitle>
          </CardHeader>
          <CardContent className="pl-6 pr-4 pb-4">
            <div className="text-4xl font-bold font-inter font-bold text-white">
              {totalFacebookClicks.toLocaleString()}
            </div>
          </CardContent>
          <img 
            src="/Facebook_Messenger_logo_2020.svg" 
            alt="Facebook Messenger" 
            className="h-16 w-16 absolute bottom-4 right-4 opacity-80"
          />
        </Card>

        <Card className="bg-muted border border-gray-600 relative overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-3 bg-green-500"></div>
          <CardHeader className="pl-6 pr-4 pt-4 pb-2">
            <CardTitle className="text-sm font-medium font-inter font-medium text-gray-200">WhatsApp Messenger Clicks</CardTitle>
          </CardHeader>
          <CardContent className="pl-6 pr-4 pb-4">
            <div className="text-4xl font-bold font-inter font-bold text-white">
              {totalWhatsAppClicks.toLocaleString()}
            </div>
          </CardContent>
          <img 
            src="/whatsapp-svgrepo-com.svg" 
            alt="WhatsApp" 
            className="h-16 w-16 absolute bottom-4 right-4 opacity-80"
          />
        </Card>
        </div>
      )}

      {/* Main Content Tabs - Only show when website ID is available */}
      {userWebsiteId && (
        <Tabs defaultValue="activity" className="space-y-6">
        <div className="flex items-center justify-between">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="activity" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Live Activity
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setUserWebsiteId('');
                toast({
                  title: "Website ID Cleared",
                  description: "Please set your website ID in Settings.",
                });
              }}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              Clear Website ID
            </Button>
            <Button 
              onClick={handleRefresh} 
              disabled={isRefreshing}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>


        <TabsContent value="activity" className="space-y-4">
          <Card className="shadow-card border-0">
            <CardHeader>
              <CardTitle className="text-xl font-inter-display font-bold">Real-time Activity</CardTitle>
              <p className="text-muted-foreground font-inter font-bold">
                Live feed of visitor interactions across all monitored websites
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {realTimeActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-4 p-3 border rounded-lg">
                    {getActivityIcon(activity.type, activity.messenger_type)}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{getActivityText(activity.type, activity.messenger_type)}</span>
                        {activity.is_new_visitor && (
                          <Badge variant="outline" className="text-xs">
                            New Visitor
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {activity.url} {activity.referrer && `• From: ${activity.referrer}`}
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(activity.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card className="shadow-card border-0">
            <CardHeader>
              <CardTitle className="text-xl font-inter-display font-bold">Tracking Setup</CardTitle>
              <p className="text-muted-foreground font-inter font-bold">
                General tracking configuration and installation instructions
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Installation Instructions */}
                <div className="space-y-4">
                  <div>
                    <Label className="text-lg font-semibold">Installation Instructions</Label>
                    <p className="text-sm text-muted-foreground mb-4">
                      Add this script to your website's &lt;head&gt; section
                    </p>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Basic Installation (Recommended)</Label>
                      <div className="relative">
                        <div className="p-4 bg-muted rounded-lg font-mono text-sm overflow-x-auto">
                          {`<script 
    src="https://revucapturestaging.netlify.app/simple-tracker.js"
    data-website-id="${userWebsiteId || 'your-website-id'}">
</script>`}
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="absolute top-2 right-2"
                          onClick={() => copyToClipboard(
                            `<script 
    src="https://revucapturestaging.netlify.app/simple-tracker.js"
    data-website-id="${userWebsiteId || 'your-website-id'}">
</script>`, 
                            'Basic Installation Script'
                          )}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Manual Configuration (Advanced)</Label>
                      <div className="relative">
                        <div className="p-4 bg-muted rounded-lg font-mono text-sm overflow-x-auto">
                          {`<script src="https://revucapturestaging.netlify.app/simple-tracker.js"></script>
<script>
SimpleTracker.init({
    websiteId: '${userWebsiteId || 'your-website-id'}',
    debug: false
});
</script>`}
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="absolute top-2 right-2"
                          onClick={() => copyToClipboard(
                            `<script src="https://revucapturestaging.netlify.app/simple-tracker.js"></script>
<script>
SimpleTracker.init({
    websiteId: '${userWebsiteId || 'your-website-id'}',
    debug: false
});
</script>`, 
                            'Manual Configuration Script'
                          )}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Configuration Options */}
                <div className="space-y-4">
                  <div>
                    <Label className="text-lg font-semibold">Tracking Configuration</Label>
                    <p className="text-sm text-muted-foreground mb-4">
                      Customize what data is collected and how often
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Batch Size</Label>
                      <Input placeholder="10 events" />
                    </div>
                    <div className="space-y-2">
                      <Label>Batch Timeout</Label>
                      <Input placeholder="5000ms" />
                    </div>
                    <div className="space-y-2">
                      <Label>Session Timeout</Label>
                      <Input placeholder="30 minutes" />
                    </div>
                    <div className="space-y-2">
                      <Label>Max Retries</Label>
                      <Input placeholder="3 attempts" />
                    </div>
                  </div>
                </div>

                {/* Privacy & Compliance */}
                <div className="space-y-4">
                  <div>
                    <Label className="text-lg font-semibold">Privacy & Compliance</Label>
                    <p className="text-sm text-muted-foreground mb-4">
                      Ensure your tracking is compliant with privacy regulations
                    </p>
                  </div>
                  
                  <div className="p-4 border rounded-lg bg-muted/50">
                    <h4 className="font-semibold mb-2">GDPR Compliance</h4>
                    <p className="text-sm text-muted-foreground mb-3">
                      Add this privacy notice to your website:
                    </p>
                    <div className="relative">
                      <div className="p-3 bg-background rounded border font-mono text-sm">
                        {`<div id="privacy-notice">
    <p>We use analytics to improve our website. 
       <a href="#" onclick="RevuCapture.optOut(); this.parentElement.style.display='none'; return false;">
           Opt out
       </a>
    </p>
</div>`}
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="absolute top-2 right-2"
                        onClick={() => copyToClipboard(
                          `<div id="privacy-notice">
    <p>We use analytics to improve our website. 
       <a href="#" onclick="RevuCapture.optOut(); this.parentElement.style.display='none'; return false;">
           Opt out
       </a>
    </p>
</div>`, 
                          'GDPR Privacy Notice'
                        )}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default WebsiteMonitoringPanel;
