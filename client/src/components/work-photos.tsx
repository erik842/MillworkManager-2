import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/use-language";
import { t } from "@/lib/translations";
import { apiRequest } from "@/lib/queryClient";
import { Camera, Upload, Share2, MapPin, Calendar, User } from "lucide-react";
import type { JobPhoto, Job, Employee } from "@shared/schema";

export function WorkPhotos() {
  const { toast } = useToast();
  const { language, isAdmin } = useLanguage();
  const queryClient = useQueryClient();
  
  // Admin mode always shows English, employee mode shows selected language
  const displayLang = isAdmin ? 'en' : language;

  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("progress");
  const [isPublic, setIsPublic] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string>("");

  // Fetch data
  const { data: jobs = [] } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const { data: photos = [] } = useQuery<JobPhoto[]>({
    queryKey: ["/api/job-photos"],
  });

  // Photo upload mutation
  const uploadPhotoMutation = useMutation({
    mutationFn: async (photoData: any) => {
      const response = await fetch("/api/job-photos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(photoData),
      });
      if (!response.ok) throw new Error("Failed to upload photo");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/job-photos"] });
      toast({
        title: t("uploadSuccess", displayLang),
        description: t("uploadSuccess", displayLang),
      });
      // Reset form
      setSelectedJobId("");
      setSelectedEmployeeId("");
      setPhotoFile(null);
      setDescription("");
      setCategory("progress");
      setIsPublic(false);
      setPhotoPreview("");
    },
    onError: (error) => {
      toast({
        title: t("error", displayLang),
        description: "Failed to upload photo",
        variant: "destructive",
      });
    }
  });

  // Social media toggle mutation
  const toggleSocialMediaMutation = useMutation({
    mutationFn: async ({ id, isPublic }: { id: string; isPublic: boolean }) => {
      const response = await fetch(`/api/job-photos/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isPublic }),
      });
      if (!response.ok) throw new Error("Failed to update photo");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/job-photos"] });
    }
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhotoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const getCurrentLocation = (): Promise<{ latitude: number; longitude: number }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation not supported"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => reject(error)
      );
    });
  };

  const handleUpload = async () => {
    if (!selectedJobId || !selectedEmployeeId) {
      toast({
        title: t("error", displayLang),
        description: t("selectJob", displayLang),
        variant: "destructive",
      });
      return;
    }

    if (!photoFile) {
      toast({
        title: t("error", displayLang),
        description: "Please select a photo to upload",
        variant: "destructive",
      });
      return;
    }

    try {
      // Get current location
      let location = null;
      try {
        const coords = await getCurrentLocation();
        location = `${coords.latitude},${coords.longitude}`;
      } catch (error) {
        console.log("Could not get location:", error);
      }

      // Convert file to base64 for demo purposes
      // In a real app, you would upload to a file storage service
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        
        uploadPhotoMutation.mutate({
          jobId: selectedJobId,
          employeeId: selectedEmployeeId,
          photoUrl: base64, // In production, this would be a URL from file storage
          description: description || null,
          category,
          isPublic,
          location,
          socialMediaPosted: false,
          likes: 0,
          tags: null,
        });
      };
      reader.readAsDataURL(photoFile);
    } catch (error) {
      toast({
        title: t("error", displayLang),
        description: "Failed to upload photo",
        variant: "destructive",
      });
    }
  };

  const filteredPhotos = selectedJobId && selectedJobId !== "all"
    ? photos.filter(photo => photo.jobId === selectedJobId)
    : photos;

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            {t("uploadPhoto", displayLang)}
          </CardTitle>
          <CardDescription>
            Document work progress and share on social media
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="job-select">{t("job", displayLang)} *</Label>
              <Select value={selectedJobId} onValueChange={setSelectedJobId}>
                <SelectTrigger>
                  <SelectValue placeholder={t("selectJob", displayLang)} />
                </SelectTrigger>
                <SelectContent>
                  {jobs.map((job) => (
                    <SelectItem key={job.id} value={job.id}>
                      {job.jobNumber} - {job.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="employee-select">{t("employee", displayLang)} *</Label>
              <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                <SelectTrigger>
                  <SelectValue placeholder={t("selectEmployee", displayLang)} />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="photo-upload">Photo *</Label>
            <Input
              id="photo-upload"
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="mt-1"
            />
          </div>

          {photoPreview && (
            <div className="mt-4">
              <img 
                src={photoPreview} 
                alt="Preview" 
                className="max-w-xs h-32 object-cover rounded-lg border"
              />
            </div>
          )}

          <div>
            <Label htmlFor="description">{t("photoDescription", displayLang)}</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this photo shows..."
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="category">{t("photoCategory", displayLang)}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="before">{t("before", displayLang)}</SelectItem>
                  <SelectItem value="progress">{t("progress", displayLang)}</SelectItem>
                  <SelectItem value="completed">{t("completed", displayLang)}</SelectItem>
                  <SelectItem value="detail">{t("detail", displayLang)}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2 mt-6">
              <Switch
                id="social-media"
                checked={isPublic}
                onCheckedChange={setIsPublic}
              />
              <Label htmlFor="social-media">{t("socialMediaReady", displayLang)}</Label>
            </div>
          </div>

          <Button 
            onClick={handleUpload}
            disabled={uploadPhotoMutation.isPending}
            className="w-full"
          >
            <Upload className="h-4 w-4 mr-2" />
            {uploadPhotoMutation.isPending ? "Uploading..." : t("uploadPhoto", displayLang)}
          </Button>
        </CardContent>
      </Card>

      {/* Photo Gallery */}
      <Card>
        <CardHeader>
          <CardTitle>{t("workPhotos", displayLang)}</CardTitle>
          <div>
            <Label htmlFor="filter-job">Filter by Job</Label>
            <Select value={selectedJobId} onValueChange={setSelectedJobId}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="All Jobs" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allJobs", displayLang)}</SelectItem>
                {jobs.map((job) => (
                  <SelectItem key={job.id} value={job.id}>
                    {job.jobNumber} - {job.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {filteredPhotos.length === 0 ? (
            <div className="text-center py-8">
              <Camera className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">{t("noPhotosYet", displayLang)}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPhotos.map((photo) => {
                const job = jobs.find(j => j.id === photo.jobId);
                const employee = employees.find(e => e.id === photo.employeeId);
                
                return (
                  <Card key={photo.id} className="overflow-hidden">
                    <div className="aspect-video relative">
                      <img 
                        src={photo.photoUrl} 
                        alt={photo.description || "Work photo"} 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 right-2 flex gap-1">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          photo.category === 'before' ? 'bg-gray-100 text-gray-800' :
                          photo.category === 'progress' ? 'bg-blue-100 text-blue-800' :
                          photo.category === 'completed' ? 'bg-green-100 text-green-800' :
                          'bg-purple-100 text-purple-800'
                        }`}>
                          {t(photo.category as any, displayLang)}
                        </span>
                        {photo.isPublic && (
                          <span className="px-2 py-1 rounded text-xs font-medium bg-orange-100 text-orange-800">
                            <Share2 className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <User className="h-4 w-4" />
                          {employee?.name}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <MapPin className="h-4 w-4" />
                          {job?.name}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="h-4 w-4" />
                          {new Date(photo.uploadedAt).toLocaleDateString()}
                        </div>
                        {photo.description && (
                          <p className="text-sm text-gray-700 mt-2">{photo.description}</p>
                        )}
                        
                        {isAdmin && (
                          <div className="flex items-center justify-between pt-2 border-t">
                            <span className="text-xs text-gray-500">
                              {photo.isPublic ? t("posted", displayLang) : t("notPosted", displayLang)}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleSocialMediaMutation.mutate({
                                id: photo.id,
                                isPublic: !photo.isPublic
                              })}
                            >
                              <Share2 className="h-3 w-3 mr-1" />
                              {t("markForSocialMedia", displayLang)}
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}