import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { MapPin, Navigation, Settings } from "lucide-react";
import type { Job } from "@shared/schema";

export function JobLocationManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const { data: jobs = [] } = useQuery<Job[]>({
    queryKey: ['/api/jobs'],
  });

  const updateJobMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<Job> }) => {
      const response = await fetch(`/api/jobs/${data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data.updates),
      });
      if (!response.ok) throw new Error('Failed to update job');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/jobs'] });
      toast({
        title: "Job Updated",
        description: "Job location settings have been updated successfully.",
      });
      setIsUpdating(false);
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update job location settings.",
        variant: "destructive",
      });
      setIsUpdating(false);
    },
  });

  const reverseGeocode = async (lat: string, lng: string): Promise<string> => {
    try {
      const response = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
      );
      const data = await response.json();
      return data.display_name || `${lat}, ${lng}`;
    } catch (error) {
      return `${lat}, ${lng}`;
    }
  };

  const getCurrentLocation = (): Promise<{ lat: number; lng: number; address: string }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation not supported"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const address = await reverseGeocode(lat.toString(), lng.toString());
          resolve({ lat, lng, address });
        },
        (error) => reject(error),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  };

  const handleSetCurrentLocation = async (jobId: string) => {
    try {
      setIsUpdating(true);
      const location = await getCurrentLocation();
      
      updateJobMutation.mutate({
        id: jobId,
        updates: {
          latitude: location.lat.toString(),
          longitude: location.lng.toString(),
          jobAddress: location.address,
        }
      });

      toast({
        title: "Location Set",
        description: "Current location has been set as the job site location.",
      });
    } catch (error) {
      toast({
        title: "Location Error",
        description: "Unable to get current location. Please enter manually.",
        variant: "destructive",
      });
      setIsUpdating(false);
    }
  };

  const handleManualLocationUpdate = (job: Job, field: string, value: string) => {
    updateJobMutation.mutate({
      id: job.id,
      updates: { [field]: value }
    });
  };

  const selectedJob = jobs.find(job => job.id === selectedJobId);

  return (
    <div className="space-y-6">
      {/* Job Location Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Job Location Management
          </CardTitle>
          <CardDescription>
            Manage job site locations and geofencing settings for accurate time tracking
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            {jobs.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No jobs available. Create a job first.</p>
            ) : (
              jobs.map((job) => {
                const hasLocation = job.latitude && job.longitude;
                const geofenceRadius = job.geofenceRadius || 100;
                
                return (
                  <div key={job.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">{job.name}</h3>
                        <p className="text-sm text-gray-600">{job.client}</p>
                        <Badge variant={job.status === "Active" ? "default" : "secondary"}>
                          {job.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        {hasLocation ? (
                          <Badge className="bg-green-100 text-green-800">
                            <MapPin className="h-3 w-3 mr-1" />
                            Location Set
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                            <Navigation className="h-3 w-3 mr-1" />
                            No Location
                          </Badge>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedJobId(selectedJobId === job.id ? null : job.id)}
                        >
                          <Settings className="h-4 w-4 mr-1" />
                          {selectedJobId === job.id ? "Close" : "Configure"}
                        </Button>
                      </div>
                    </div>
                    
                    {hasLocation && (
                      <div className="text-sm text-gray-600 space-y-1">
                        <p className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {job.jobAddress || `${job.latitude}, ${job.longitude}`}
                        </p>
                        <p>Geofence Radius: {geofenceRadius}m</p>
                        {job.workingHours && <p>Working Hours: {job.workingHours}</p>}
                      </div>
                    )}

                    {/* Expanded Configuration */}
                    {selectedJobId === job.id && (
                      <div className="border-t pt-4 mt-4 space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <Label>Job Address</Label>
                            <Textarea
                              placeholder="Enter job site address"
                              value={job.jobAddress || ""}
                              onChange={(e) => handleManualLocationUpdate(job, "jobAddress", e.target.value)}
                              className="h-20"
                            />
                            
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label>Latitude</Label>
                                <Input
                                  placeholder="40.7128"
                                  value={job.latitude || ""}
                                  onChange={(e) => handleManualLocationUpdate(job, "latitude", e.target.value)}
                                />
                              </div>
                              <div>
                                <Label>Longitude</Label>
                                <Input
                                  placeholder="-74.0060"
                                  value={job.longitude || ""}
                                  onChange={(e) => handleManualLocationUpdate(job, "longitude", e.target.value)}
                                />
                              </div>
                            </div>

                            <div>
                              <Label>Geofence Radius (meters)</Label>
                              <Input
                                type="number"
                                placeholder="100"
                                value={job.geofenceRadius?.toString() || ""}
                                onChange={(e) => handleManualLocationUpdate(job, "geofenceRadius", (parseInt(e.target.value) || 100).toString())}
                              />
                            </div>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <Label>Working Hours</Label>
                              <Input
                                placeholder="7:00 AM - 5:00 PM"
                                value={job.workingHours || ""}
                                onChange={(e) => handleManualLocationUpdate(job, "workingHours", e.target.value)}
                              />
                            </div>

                            <div>
                              <Label>Lockbox Code</Label>
                              <Input
                                placeholder="Entry code or instructions"
                                value={job.lockboxCode || ""}
                                onChange={(e) => handleManualLocationUpdate(job, "lockboxCode", e.target.value)}
                              />
                            </div>

                            <div>
                              <Label>Additional Notes</Label>
                              <Textarea
                                placeholder="Parking, access, special instructions..."
                                value={job.additionalNotes || ""}
                                onChange={(e) => handleManualLocationUpdate(job, "additionalNotes", e.target.value)}
                                className="h-20"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2 pt-2">
                          <Button
                            onClick={() => handleSetCurrentLocation(job.id)}
                            disabled={isUpdating}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Navigation className="h-4 w-4 mr-2" />
                            Use Current Location
                          </Button>
                          
                          {hasLocation && (
                            <Button
                              variant="outline"
                              onClick={() => {
                                const mapsUrl = `https://www.google.com/maps?q=${job.latitude},${job.longitude}`;
                                window.open(mapsUrl, '_blank');
                              }}
                            >
                              <MapPin className="h-4 w-4 mr-2" />
                              View on Maps
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Geofencing Info */}
      <Card>
        <CardHeader>
          <CardTitle>How Geofencing Works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-600">
          <p>• <strong>Location Tracking:</strong> When employees clock in, their GPS location is recorded</p>
          <p>• <strong>Geofence Alerts:</strong> If clocking in outside the specified radius, a warning is shown</p>
          <p>• <strong>Flexible Radius:</strong> Set different geofence sizes per job (50-500 meters recommended)</p>
          <p>• <strong>Address Lookup:</strong> GPS coordinates are automatically converted to readable addresses</p>
          <p>• <strong>Visual Indicators:</strong> Active employees show location status and any geofence violations</p>
        </CardContent>
      </Card>
    </div>
  );
}