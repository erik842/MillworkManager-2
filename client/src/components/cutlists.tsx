import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Search, Plus, Download, FileText, Printer, Edit, MoreVertical, Calculator, Ruler, Package, Settings, Layers, Grid, Home, Crown, Scissors, BarChart3, Maximize2, X, Archive, Trash2, CheckCircle, Clock, Home as InstallIcon, Flag } from "lucide-react";
import type { Job, Cutlist, CutlistItem } from "@shared/schema";
import { useLanguage } from "@/hooks/use-language";
import { t } from "@/lib/translations";
import { Link } from "wouter";

// Helper function to parse fractional input
const parseFractionalInput = (input: string): number => {
  if (!input || input.trim() === '') return 0;
  
  const cleaned = input.trim();
  
  // Handle feet measurements like "5'" or "10'"
  const feetMatch = cleaned.match(/^(\d+(?:\.\d+)?)'$/);
  if (feetMatch) {
    return parseFloat(feetMatch[1]) * 12; // Convert feet to inches
  }
  
  // Handle feet and inches like "5' 6\"" or "5'6\"" (requires both ' and " marks)
  const feetInchesMatch = cleaned.match(/^(\d+(?:\.\d+)?)'?\s*(\d+(?:\.\d+)?)"$/);
  if (feetInchesMatch && cleaned.includes("'")) {
    const feet = parseFloat(feetInchesMatch[1]);
    const inches = parseFloat(feetInchesMatch[2]);
    return feet * 12 + inches;
  }
  
  // Handle mixed numbers like "3 1/2" 
  const mixedMatch = cleaned.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = parseInt(mixedMatch[1]);
    const numerator = parseInt(mixedMatch[2]);
    const denominator = parseInt(mixedMatch[3]);
    return whole + (numerator / denominator);
  }
  
  // Handle fractions like "1/2"
  const fractionMatch = cleaned.match(/^(\d+)\/(\d+)$/);
  if (fractionMatch) {
    const numerator = parseInt(fractionMatch[1]);
    const denominator = parseInt(fractionMatch[2]);
    return numerator / denominator;
  }
  
  // Handle decimal or whole numbers
  const number = parseFloat(cleaned);
  return isNaN(number) ? 0 : number;
};

// Helper function to convert decimal to closest 16th fraction
const decimalToFraction = (decimal: number): string => {
  const sixteenths = Math.round(decimal * 16);
  
  if (sixteenths === 0) return "";
  if (sixteenths === 16) return "1";
  
  // Simplify the fraction
  const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
  const divisor = gcd(sixteenths, 16);
  const num = sixteenths / divisor;
  const den = 16 / divisor;
  
  return `${num}/${den}`;
};

// Helper function to round value to nearest 16th for consistent calculations
const roundToSixteenths = (value: number): number => {
  return Math.round(value * 16) / 16;
};

// Helper function to format numbers for display (show as fractions where appropriate)
const formatDimensionDisplay = (value: number): string => {
  if (value === 0) return "0";
  
  const whole = Math.floor(value);
  const decimal = value - whole;
  const fraction = decimalToFraction(decimal);
  
  if (fraction === "" && whole > 0) {
    return `${whole}`;
  } else if (fraction !== "" && whole > 0) {
    return `${whole} ${fraction}`;
  } else if (fraction !== "") {
    return fraction;
  } else {
    return `${whole}`;
  }
};

export default function Cutlists() {
  const { toast } = useToast();
  const { language, isAdmin } = useLanguage();
  
  // Admin mode always shows English, employee mode shows selected language
  const displayLang = isAdmin ? 'en' : language;
  
  const [searchTerm, setSearchTerm] = useState("");
  const [jobFilter, setJobFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showGenerator, setShowGenerator] = useState(false);
  const [selectedGenerator, setSelectedGenerator] = useState("");
  const [generatorParams, setGeneratorParams] = useState<Record<string, any>>({});
  const [showOptimizer, setShowOptimizer] = useState(false);
  const [activeTab, setActiveTab] = useState("select");


  // Initialize default values when generator is selected
  useEffect(() => {
    if (selectedGenerator === "door_trim") {
      setGeneratorParams(prev => ({
        ...prev,
        casingWidth: prev.casingWidth || 3.5,
        doorReveal: prev.doorReveal || 0.3125, // 5/16"
        doors: prev.doors || [],
        casingThickness: prev.casingThickness || "11/16",
        material: prev.material || "Poplar",
        capDetail: prev.capDetail || "none",
        jointMethod: prev.jointMethod || "pocket_screws",
        usePlinthBlocks: prev.usePlinthBlocks || false
      }));
    }
  }, [selectedGenerator]);
  const [selectedCutlistForOptimization, setSelectedCutlistForOptimization] = useState<string>("");
  const [optimizationResults, setOptimizationResults] = useState<Array<{
    material: string;
    thickness: string;
    cuts: Array<{
      boardLength: number;
      pieces: Array<{ length: number; quantity: number; description: string }>;
      waste: number;
      utilization: number;
    }>;
    totalBoardFeet: number;
    wastePercentage: number;
    boardsNeeded: number;
  }>>([]);
  const [optimizationSettings, setOptimizationSettings] = useState({
    standardLengths: [8, 10, 12, 16],
    sawKerf: 0.125,
    minimumWaste: 6,
    materialType: "lumber"
  });
  const [newCutlist, setNewCutlist] = useState({
    name: "",
    jobId: "",
    type: "",
  });

  // Cutlist categories and types
  const cutlistCategories = {
    interior_trim: {
      name: "Interior Trim",
      icon: "🏠",
      types: [
        { id: "baseboard", name: "Baseboard", icon: "📏" },
        { id: "crown_moulding", name: "Crown Moulding", icon: "👑" },
        { id: "door_trim", name: "Door Trim", icon: "🚪" },
        { id: "window_trim", name: "Window Trim", icon: "🪟" },
        { id: "wall_paneling", name: "Wall Paneling", icon: "🏠" },
        { id: "coffered_ceilings", name: "Coffered Ceilings", icon: "⬜" },
        { id: "closets", name: "Closets", icon: "🗄️" }
      ]
    }
  };

  // Flatten all types for backward compatibility
  const cutlistTypes = [
    ...cutlistCategories.interior_trim.types
  ];

  // Fetch jobs for filter dropdown
  const { data: jobs = [] } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  // Fetch cutlists
  const { data: cutlists = [], isLoading } = useQuery<Cutlist[]>({
    queryKey: ["/api/cutlists"],
  });

  // Fetch cutlist items for each cutlist
  const cutlistItemsQueries = useQuery({
    queryKey: ["/api/cutlist-items", cutlists.map(c => c.id)],
    queryFn: async () => {
      const itemsMap: Record<string, CutlistItem[]> = {};
      for (const cutlist of cutlists) {
        try {
          const response = await fetch(`/api/cutlists/${cutlist.id}/items`, {
            credentials: "include",
          });
          if (response.ok) {
            itemsMap[cutlist.id] = await response.json();
          } else {
            itemsMap[cutlist.id] = [];
          }
        } catch {
          itemsMap[cutlist.id] = [];
        }
      }
      return itemsMap;
    },
    enabled: cutlists.length > 0,
  });

  // Update cutlist status mutation
  const updateCutlistStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return await apiRequest("PATCH", `/api/cutlists/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cutlists"] });
      toast({
        title: "Status Updated",
        description: "Cutlist status has been updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update cutlist status",
        variant: "destructive",
      });
    },
  });

  // Delete cutlist mutation
  const deleteCutlistMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cutlists/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cutlists"] });
      toast({
        title: "Cutlist Deleted",
        description: "Cutlist has been deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete cutlist",
        variant: "destructive",
      });
    },
  });

  // Create cutlist mutation
  // Advanced optimization algorithm for cutting optimization
  const optimizeCutlist = (items: CutlistItem[], settings: typeof optimizationSettings) => {
    const { standardLengths, sawKerf, minimumWaste } = settings;
    
    // Group items by material and thickness
    const groupedItems = items.reduce((groups, item) => {
      // Extract material from notes since it's stored there during generation
      let material = 'Poplar'; // Default material for trim work
      
      if (item.notes) {
        // Look for material specified in notes after " - " 
        const materialMatch = item.notes.match(/material[:\s]+([^\-,\n]+)/i);
        if (materialMatch) {
          material = materialMatch[1].trim();
        } else {
          // Look for common material names anywhere in notes
          const commonMaterials = ['Pine', 'Oak', 'Maple', 'Cherry', 'MDF', 'Plywood', 'Poplar'];
          const foundMaterial = commonMaterials.find(mat => 
            item.notes!.toLowerCase().includes(mat.toLowerCase())
          );
          if (foundMaterial) {
            material = foundMaterial;
          }
        }
      }
      
      // Convert thickness to string and handle fractional input
      const thickness = item.thickness ? item.thickness.toString() : 'unknown';
      const key = `${material}_${thickness}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
      return groups;
    }, {} as Record<string, CutlistItem[]>);

    const optimizationResults = Object.entries(groupedItems).map(([materialKey, materialItems]) => {
      console.log(`Processing ${materialKey}:`, materialItems);
      
      // Sort items by length descending for better optimization
      const sortedItems = materialItems
        .filter(item => {
          const length = parseFractionalInput(item.length?.toString() || '0');
          console.log(`Item ${item.description}: length=${item.length}, parsed=${length}, valid=${length > 0}`);
          return item.length && length > 0;
        })
        .sort((a, b) => parseFractionalInput(b.length?.toString() || '0') - parseFractionalInput(a.length?.toString() || '0'));
      
      console.log(`Sorted items for ${materialKey}:`, sortedItems.length);

      const cuts: Array<{
        boardLength: number;
        pieces: Array<{ length: number; quantity: number; description: string }>;
        waste: number;
        utilization: number;
      }> = [];

      let remainingItems = [...sortedItems];
      console.log(`Starting optimization with ${remainingItems.length} items`);

      while (remainingItems.length > 0) {
        let bestFit = null;
        let bestUtilization = 0;
        console.log(`Trying to fit ${remainingItems.length} remaining items`);

        // Try each standard length
        for (const boardLength of standardLengths) {
          console.log(`Trying board length: ${boardLength} feet (${boardLength * 12} inches)`);
          const fit = findBestFit(remainingItems, boardLength * 12, sawKerf, minimumWaste); // Convert feet to inches
          console.log(`Fit result for ${boardLength}': utilization=${fit.utilization}%, pieces=${fit.pieces.length}`);
          if (fit.utilization > bestUtilization) {
            bestFit = { ...fit, boardLength: boardLength * 12 }; // Store in inches
            bestUtilization = fit.utilization;
          }
        }

        if (bestFit && bestFit.pieces.length > 0) {
          cuts.push(bestFit);
          console.log(`Added cut with ${bestFit.pieces.length} pieces, board length: ${bestFit.boardLength} inches, utilization: ${bestFit.utilization}%`);
          
          // Remove used pieces from remaining items
          bestFit.pieces.forEach(piece => {
            const itemIndex = remainingItems.findIndex(item => 
              parseFractionalInput(item.length?.toString() || '0') === piece.length && 
              item.description === piece.description
            );
            if (itemIndex >= 0) {
              if (remainingItems[itemIndex].quantity > piece.quantity) {
                remainingItems[itemIndex].quantity -= piece.quantity;
              } else {
                remainingItems.splice(itemIndex, 1);
              }
            }
          });
          console.log(`Remaining items after cut: ${remainingItems.length}`);
        } else {
          console.log(`No valid fit found, breaking out of loop`);
          break;
        }
      }

      // Calculate board feet (Length in feet × Width in inches × Thickness in inches ÷ 12)
      const thicknessValue = parseFractionalInput(materialKey.split('_')[1]) || 0.75; // Default to 3/4"
      const totalBoardFeet = cuts.reduce((sum, cut) => 
        sum + (cut.boardLength * thicknessValue * 1) / 12, 0
      );
      
      const totalWaste = cuts.reduce((sum, cut) => sum + cut.waste, 0);
      const wastePercentage = totalWaste / cuts.reduce((sum, cut) => sum + cut.boardLength, 0) * 100;

      const result = {
        material: materialKey.split('_')[0],
        thickness: materialKey.split('_')[1],
        cuts,
        totalBoardFeet,
        wastePercentage,
        boardsNeeded: cuts.length
      };
      
      console.log(`Final result for ${materialKey}:`, result);
      return result;
    });

    return optimizationResults;
  };

  const findBestFit = (items: CutlistItem[], boardLength: number, sawKerf: number, minimumWaste: number) => {
    let remainingLength = boardLength;
    const selectedPieces: Array<{ length: number; quantity: number; description: string }> = [];
    
    // Greedy approach: try to fit as many pieces as possible
    for (const item of items) {
      const itemLength = parseFractionalInput(item.length?.toString() || '0');
      const pieceLength = itemLength + sawKerf;
      const maxQuantity = Math.floor(remainingLength / pieceLength);
      const quantityToUse = Math.min(maxQuantity, item.quantity);
      
      if (quantityToUse > 0) {
        selectedPieces.push({
          length: itemLength,
          quantity: quantityToUse,
          description: item.description
        });
        remainingLength -= quantityToUse * pieceLength;
      }
    }

    const waste = Math.max(0, remainingLength - minimumWaste);
    const utilization = ((boardLength - remainingLength) / boardLength) * 100;

    return {
      pieces: selectedPieces,
      waste,
      utilization
    };
  };

  const createCutlistMutation = useMutation({
    mutationFn: async (cutlist: any) => {
      return await apiRequest("POST", "/api/cutlists", cutlist);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cutlists"] });
      toast({
        title: "Cutlist Created",
        description: "New cutlist has been created successfully.",
      });
      setNewCutlist({
        name: "",
        jobId: "",
        type: "",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Create Cutlist",
        description: "Could not create the cutlist. Please try again.",
        variant: "destructive",
      });
    },
  });



  const handleCreateCutlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCutlist.name || !newCutlist.jobId || !newCutlist.type) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    createCutlistMutation.mutate(newCutlist);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-500";
      case "completed":
        return "bg-blue-500";
      case "installed":
        return "bg-gray-800";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Active";
      case "completed":
        return "Completed";
      case "installed":
        return "Installed";
      default:
        return status;
    }
  };

  const getItemStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-success";
      case "in_progress":
        return "bg-warning";
      case "pending":
        return "bg-gray-500";
      default:
        return "bg-gray-500";
    }
  };

  const getItemStatusLabel = (status: string) => {
    switch (status) {
      case "completed":
        return "Complete";
      case "in_progress":
        return "In Progress";
      case "pending":
        return "Pending";
      default:
        return status;
    }
  };

  const getJobName = (jobId: string) => {
    return jobs.find(job => job.id === jobId)?.name || "Unknown Job";
  };

  const getJobNumber = (jobId: string) => {
    return jobs.find(job => job.id === jobId)?.jobNumber || "";
  };

  const filteredCutlists = cutlists.filter((cutlist) => {
    const cutlistTypeName = cutlistTypes.find(t => t.id === cutlist.type)?.name || cutlist.type;
    const matchesSearch = cutlist.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         cutlistTypeName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesJob = jobFilter === "all" || cutlist.jobId === jobFilter;
    
    // Category filter
    let matchesCategory = true;
    if (categoryFilter !== "all") {
      const typeCategory = Object.entries(cutlistCategories).find(([_, category]) => 
        category.types.some(type => type.id === cutlist.type)
      )?.[0];
      matchesCategory = typeCategory === categoryFilter;
    }
    
    return matchesSearch && matchesJob && matchesCategory;
  });

  const cutlistItems = cutlistItemsQueries.data || {};

  if (isLoading) {
    return <div className="text-center py-8">Loading cutlists...</div>;
  }

  return (
    <div className="px-3 sm:px-4 py-4 space-y-6">
      {/* Mobile-Optimized Header with Home Button */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-3 sm:space-y-0">
        <h1 className="text-xl sm:text-2xl font-bold text-center sm:text-left">{t("cutlistManagement", displayLang)}</h1>
        <Link href="/">
          <Button variant="ghost" size="sm" className="w-full sm:w-auto py-3 sm:py-2">
            <Home className="h-4 w-4 mr-2" />
            {t("home", displayLang)}
          </Button>
        </Link>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0">
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 flex-1">
          {/* Generate Cutlist button moved to far left */}
          <Button 
            onClick={() => {
              setActiveTab("select");
              setSelectedGenerator("");
              setShowGenerator(true);
            }}
            className="bg-primary text-white hover:bg-primary-dark"
          >
            <Calculator size={16} className="mr-2" />
            Cutlist Generator
          </Button>
          
          {/* Search moved next to the generator button */}
          <div className="relative flex-1 max-w-md">
            <Input
              type="text"
              placeholder="Search cutlists..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="text-gray-400" size={16} />
            </div>
          </div>
          
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {Object.entries(cutlistCategories).map(([key, category]) => (
                <SelectItem key={key} value={key}>
                  <span className="flex items-center gap-2">
                    <span>{category.icon}</span>
                    {category.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={jobFilter} onValueChange={setJobFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All Jobs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Jobs</SelectItem>
              {jobs.map((job) => (
                <SelectItem key={job.id} value={job.id}>
                  {job.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex space-x-3">
          <Button variant="outline" onClick={() => setShowOptimizer(true)}>
            <Calculator size={16} className="mr-2" />
            {t("cutlistOptimizer", displayLang)}
          </Button>
          <Button variant="outline">
            <Download size={16} className="mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Cutlists */}
      <div className="space-y-6">
        {filteredCutlists.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchTerm || jobFilter !== "all" || categoryFilter !== "all" ? "No cutlists match your filters" : "No cutlists created yet"}
          </div>
        ) : (
          filteredCutlists.map((cutlist) => {
            const items = cutlistItems[cutlist.id] || [];
            const completedItems = items.filter(item => item.status === 'completed').reduce((sum, item) => sum + item.quantity, 0);
            const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

            return (
              <Card key={cutlist.id}>
                <CardContent className="p-6 border-b border-gray-200">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{cutlist.name}</h3>
                      <p className="text-sm text-gray-600">
                        Job: {cutlist.jobId ? getJobName(cutlist.jobId) + ' (#' + getJobNumber(cutlist.jobId) + ')' : 'Standalone Cutlist'}
                      </p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Badge className={`${getStatusColor(cutlist.status)} text-white flex items-center gap-1`}>
                        {cutlist.status === "installed" && <Flag size={12} />}
                        {getStatusLabel(cutlist.status)}
                      </Badge>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => updateCutlistStatusMutation.mutate({ id: cutlist.id, status: "active" })}
                            disabled={cutlist.status === "active"}
                          >
                            <Clock size={16} className="mr-2" />
                            Set Active
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => updateCutlistStatusMutation.mutate({ id: cutlist.id, status: "completed" })}
                            disabled={cutlist.status === "completed"}
                          >
                            <CheckCircle size={16} className="mr-2" />
                            Mark Completed
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => updateCutlistStatusMutation.mutate({ id: cutlist.id, status: "installed" })}
                            disabled={cutlist.status === "installed"}
                          >
                            <Flag size={16} className="mr-2" />
                            Mark Installed
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this cutlist? This action cannot be undone.")) {
                                deleteCutlistMutation.mutate(cutlist.id);
                              }
                            }}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 size={16} className="mr-2" />
                            Delete Cutlist
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                    <div>
                      <span className="text-gray-600">Type:</span>
                      <p className="font-medium flex items-center gap-1">
                        <span>{cutlistTypes.find(t => t.id === cutlist.type)?.icon}</span>
                        {cutlistTypes.find(t => t.id === cutlist.type)?.name || cutlist.type}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-600">Total Pieces:</span>
                      <p className="font-medium">{totalItems} pieces</p>
                    </div>

                  </div>

                  {cutlist.status === 'draft' ? (
                    <div className="text-center py-8 text-gray-500">
                      <FileText size={48} className="mx-auto mb-2" />
                      <p>Cutlist is in draft mode</p>
                      <Button 
                        className="mt-3 bg-primary hover:bg-primary-dark"
                        onClick={() => {
                          const items = cutlistItems[cutlist.id] || [];
                          
                          // Handle different cutlist types
                          if (cutlist.type === "closets") {
                            // Group items by closet label to reconstruct individual closets
                            const closetGroups: Record<string, any> = {};
                            
                            items.forEach(item => {
                              // Extract closet label from description (e.g., "Closet 1 - Side Cleats")
                              const match = item.description.match(/^([^-]+)\s*-/);
                              if (match) {
                                const closetLabel = match[1].trim();
                                if (!closetGroups[closetLabel]) {
                                  closetGroups[closetLabel] = {
                                    id: Date.now() + Math.random(),
                                    label: closetLabel,
                                    width: 0,
                                    depth: 0,
                                    type: "linen"
                                  };
                                }
                                
                                // Extract dimensions from notes to reconstruct closet size
                                if (item.notes && item.notes.includes('" W x ')) {
                                  const dimensionMatch = item.notes.match(/(\d+(?:\.\d+)?)" W x (\d+(?:\.\d+)?)" D/);
                                  if (dimensionMatch) {
                                    closetGroups[closetLabel].width = parseFloat(dimensionMatch[1]);
                                    closetGroups[closetLabel].depth = parseFloat(dimensionMatch[2]);
                                  }
                                }
                                
                                // Determine type based on existing items
                                if (item.description.includes("Closet Pole") || item.description.includes("Top Shelf")) {
                                  closetGroups[closetLabel].type = "shelf_and_pole";
                                }
                              }
                            });
                            
                            // Convert grouped closets to array
                            const reconstructedClosets = Object.values(closetGroups).map((closet: any) => ({
                              ...closet,
                              widthInput: closet.width.toString(),
                              depthInput: closet.depth.toString()
                            }));
                            
                            setGeneratorParams({
                              closets: reconstructedClosets,
                              jobId: cutlist.jobId
                            });
                            setSelectedGenerator("closets");
                            
                            toast({
                              title: "Edit Mode",
                              description: `Loaded ${reconstructedClosets.length} existing closets for editing`,
                            });
                          } else if (cutlist.type === "door_trim") {
                            // Reconstruct door trim parameters from existing items
                            const doorGroups: Record<string, any> = {};
                            
                            items.forEach(item => {
                              // Extract door info from description (e.g., "Door 1 - Head Casing")
                              const match = item.description.match(/^Door (\d+)\s*-/);
                              if (match) {
                                const doorIndex = match[1];
                                if (!doorGroups[doorIndex]) {
                                  doorGroups[doorIndex] = {
                                    id: Date.now() + Math.random() + parseInt(doorIndex),
                                    label: `Door ${doorIndex}`,
                                    width: 0,
                                    height: 0
                                  };
                                }
                                
                                // Extract door dimensions from notes
                                if (item.notes && item.notes.includes('" W x ')) {
                                  const dimensionMatch = item.notes.match(/(\d+(?:\.\d+)?)" W x (\d+(?:\.\d+)?)" H/);
                                  if (dimensionMatch) {
                                    doorGroups[doorIndex].width = parseFloat(dimensionMatch[1]);
                                    doorGroups[doorIndex].height = parseFloat(dimensionMatch[2]);
                                  }
                                }
                              }
                            });
                            
                            const reconstructedDoors = Object.values(doorGroups).map((door: any) => ({
                              ...door,
                              widthInput: door.width.toString(),
                              heightInput: door.height.toString()
                            }));
                            
                            // Extract casing specifications from first item's notes
                            const firstItem = items[0];
                            let casingWidth = 3.5;
                            let casingThickness = "11/16";
                            let material = "Poplar";
                            
                            if (firstItem?.notes) {
                              const casingMatch = firstItem.notes.match(/(\d+(?:\.\d+)?)" wide casing/);
                              if (casingMatch) casingWidth = parseFloat(casingMatch[1]);
                              
                              const materialMatch = firstItem.notes.match(/Material:\s*([^,\n]+)/);
                              if (materialMatch) material = materialMatch[1].trim();
                            }
                            
                            setGeneratorParams({
                              doors: reconstructedDoors,
                              casingWidth,
                              casingThickness,
                              material,
                              doorReveal: 0.3125,
                              capDetail: "none",
                              jointMethod: "pocket_screws",
                              usePlinthBlocks: false,
                              jobId: cutlist.jobId
                            });
                            setSelectedGenerator("door_trim");
                            
                            toast({
                              title: "Edit Mode",
                              description: `Loaded ${reconstructedDoors.length} existing doors for editing`,
                            });
                          } else if (cutlist.type === "baseboard") {
                            // Reconstruct baseboard configuration from existing configuration
                            try {
                              const config = JSON.parse(cutlist.configuration || '{}');
                              let baseboardRooms = config.baseboardRooms || [];
                              
                              // Clean up escaped quotes in piece lengths and ensure proper format
                              baseboardRooms = baseboardRooms.map((room: any) => ({
                                ...room,
                                pieces: (room.pieces || []).map((piece: any) => ({
                                  ...piece,
                                  // Clean length and ensure it's in the right format for editing
                                  length: piece.length.replace(/\\"|"/g, ''),
                                  leftEnd: piece.leftEnd || 'miter',
                                  rightEnd: piece.rightEnd || 'miter',
                                  notes: piece.notes || ''
                                }))
                              }));
                              
                              // Extract parameters from first item if available
                              const itemsArray = Array.isArray(items) ? items : Object.values(items);
                              const firstItem = itemsArray[0];
                              let material = firstItem?.material || "Poplar";
                              let profileHeight = firstItem?.width || 5.5;
                              let thickness = firstItem?.thickness?.toString() || "3/4";
                              let baseType = "1_piece";
                              let includeShoe = itemsArray.some(item => item.description?.toLowerCase().includes('shoe'));
                              
                              // Set generator type first, then parameters with delay to ensure form is ready
                              setSelectedGenerator("baseboard");
                              
                              // Use setTimeout to ensure the baseboard generator form is fully rendered
                              setTimeout(() => {
                                setGeneratorParams({
                                  material,
                                  profileHeight: Number(profileHeight),
                                  thickness,
                                  baseboardRooms, // This contains all rooms with their pieces
                                  baseType,
                                  includeShoe,
                                  capHeight: 1.5,
                                  jobId: cutlist.jobId || null,
                                  editMode: true,
                                  originalCutlistId: cutlist.id,
                                  originalCutlistName: cutlist.name
                                });
                              }, 200); // Increased timeout for better reliability
                              
                              toast({
                                title: "Edit Mode Active", 
                                description: `Loading ${baseboardRooms.length} rooms with all pieces for editing`,
                              });
                            } catch (error) {
                              console.error("EDIT ERROR: Full error details:", error);
                              toast({
                                title: "Edit Error",
                                description: `Error: ${error.message || 'Unknown error'}`,
                                variant: "destructive"
                              });
                            }
                          } else {
                            // For other cutlist types, open a generic edit mode
                            setGeneratorParams({
                              existingItems: items,
                              jobId: cutlist.jobId,
                              editMode: true,
                              originalCutlistId: cutlist.id,
                              originalCutlistName: cutlist.name
                            });
                            setSelectedGenerator(cutlist.type);
                            
                            toast({
                              title: "Edit Mode",
                              description: `Loaded ${items.length} existing items for editing`,
                            });
                          }
                          
                          setShowGenerator(true);
                        }}
                      >
                        Edit Cutlist
                      </Button>
                    </div>
                  ) : (
                    <>
                      {/* Visual Wall Mapping - Show for baseboard cutlists */}
                      {cutlist.type === "baseboard" && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                          <h4 className="text-lg font-semibold text-blue-900 mb-3">Visual Wall Mapping</h4>
                          
                          {/* Standard Installation Notes */}
                          <div className="bg-blue-100 border border-blue-300 rounded p-3 mb-4">
                            <h5 className="font-medium text-blue-900 mb-2">Standard Installation Notes:</h5>
                            <p className="text-sm text-blue-800">
                              • All butt joints: biscuit and glued<br/>
                              • When flush with casing: biscuits in each joint from baseboard to casing legs<br/>
                              • Pieces numbered clockwise starting from wall 1 (entry point)
                            </p>
                          </div>
                          <div className="space-y-4">
                            {(() => {
                              try {
                                const config = JSON.parse(cutlist.configuration || '{}');
                                const baseboardRooms = config.baseboardRooms || [];
                                
                                return baseboardRooms.map((room: any, roomIndex: number) => (
                                  <div key={room.id || roomIndex} className="bg-white border border-blue-300 rounded-lg p-4">
                                    <h5 className="font-medium text-blue-800 mb-3">{room.name || `Room ${roomIndex + 1}`}</h5>
                                    
                                    {/* Enhanced Room Layout Diagram */}
                                    <div className="relative bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 mb-4 border border-blue-300">
                                      <div className="text-sm font-semibold text-blue-800 mb-4 text-center">
                                        📐 Room Layout Diagram (Clockwise Installation)
                                      </div>
                                      
                                      {/* Enhanced rectangular room representation */}
                                      <div className="relative mx-auto" style={{width: '320px', height: '240px'}}>
                                        {/* Room interior */}
                                        <div className="absolute top-12 left-12 right-12 bottom-12 bg-white/70 rounded border border-gray-300">
                                          <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-600">
                                            Room Interior
                                          </div>
                                        </div>
                                        
                                        {/* Enhanced walls with better styling */}
                                        {/* Top wall */}
                                        <div className="absolute top-0 left-12 right-12 h-12 bg-gradient-to-b from-blue-300 to-blue-200 border-2 border-blue-500 rounded-t-lg flex items-center justify-center shadow-sm">
                                          <span className="text-sm font-bold text-blue-900">Wall 1</span>
                                        </div>
                                        
                                        {/* Right wall */}
                                        <div className="absolute top-12 right-0 bottom-12 w-12 bg-gradient-to-l from-blue-300 to-blue-200 border-2 border-blue-500 rounded-r-lg flex items-center justify-center shadow-sm">
                                          <span className="text-sm font-bold text-blue-900 transform -rotate-90">Wall 2</span>
                                        </div>
                                        
                                        {/* Bottom wall */}
                                        <div className="absolute bottom-0 left-12 right-12 h-12 bg-gradient-to-t from-blue-300 to-blue-200 border-2 border-blue-500 rounded-b-lg flex items-center justify-center shadow-sm">
                                          <span className="text-sm font-bold text-blue-900">Wall 3</span>
                                        </div>
                                        
                                        {/* Left wall */}
                                        <div className="absolute top-12 left-0 bottom-12 w-12 bg-gradient-to-r from-blue-300 to-blue-200 border-2 border-blue-500 rounded-l-lg flex items-center justify-center shadow-sm">
                                          <span className="text-sm font-bold text-blue-900 transform rotate-90">Wall 4</span>
                                        </div>
                                        
                                        {/* Enhanced entry indicator */}
                                        <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2">
                                          <div className="bg-green-100 border border-green-400 rounded-full px-2 py-1">
                                            <div className="text-green-700 text-xs font-medium flex items-center">
                                              🚪 Entry Point
                                            </div>
                                          </div>
                                        </div>
                                        
                                        {/* Enhanced piece annotations with better styling */}
                                        {room.pieces && room.pieces.map((piece: any, pieceIndex: number) => {
                                          const pieceNumber = pieceIndex + 1;
                                          const positions = [
                                            { top: '-20px', left: '50%', transform: 'translateX(-50%)', wallSide: 'top' },
                                            { top: '50%', right: '-20px', transform: 'translateY(-50%)', wallSide: 'right' },
                                            { bottom: '-20px', left: '50%', transform: 'translateX(-50%)', wallSide: 'bottom' },
                                            { top: '50%', left: '-20px', transform: 'translateY(-50%)', wallSide: 'left' }
                                          ];
                                          
                                          const position = positions[pieceIndex % 4];
                                          const cleanLength = piece.length.replace(/['"]/g, '');
                                          
                                          return (
                                            <div key={piece.id || pieceIndex} className="absolute group">
                                              {/* Enhanced piece marker */}
                                              <div
                                                className="relative bg-gradient-to-br from-yellow-300 to-yellow-400 border-2 border-yellow-600 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold text-yellow-900 shadow-lg hover:scale-110 transition-transform cursor-pointer"
                                                style={position}
                                              >
                                                {pieceNumber}
                                              </div>
                                              
                                              {/* Enhanced tooltip with piece details */}
                                              <div 
                                                className="absolute z-10 bg-gray-900 text-white text-xs rounded-lg p-3 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap"
                                                style={{
                                                  ...position,
                                                  marginTop: position.top ? '32px' : position.bottom ? '-80px' : '0',
                                                  marginLeft: position.left ? '32px' : position.right ? '-120px' : '0',
                                                  transform: 'none'
                                                }}
                                              >
                                                <div className="font-semibold text-yellow-300">Piece {pieceNumber}</div>
                                                <div className="mt-1">
                                                  <div>📏 Length: {cleanLength}"</div>
                                                  <div>⬅️ Left: {piece.leftEnd}</div>
                                                  <div>➡️ Right: {piece.rightEnd}</div>
                                                  {piece.notes && <div>📝 {piece.notes}</div>}
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })}
                                        
                                        {/* Clockwise direction indicator */}
                                        <div className="absolute top-6 right-6">
                                          <div className="bg-blue-200 border border-blue-400 rounded-full p-2 shadow-sm">
                                            <div className="text-blue-800 text-lg">🔄</div>
                                          </div>
                                        </div>
                                      </div>
                                      
                                      <div className="bg-blue-200 border border-blue-400 rounded-lg p-3 mt-4">
                                        <div className="text-sm text-blue-800 text-center">
                                          <span className="font-semibold">Installation Guide:</span> Start at Wall 1 (entry point) and work clockwise. 
                                          Hover over numbered pieces for detailed specifications.
                                        </div>
                                      </div>
                                    </div>
                                    
                                    {/* Enhanced Piece Details Table */}
                                    <div className="bg-white rounded-lg border border-blue-300 overflow-hidden shadow-sm">
                                      <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2">
                                        <h6 className="text-white font-semibold text-sm">📋 Installation Sequence & Specifications</h6>
                                      </div>
                                      <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                          <thead>
                                            <tr className="bg-gradient-to-r from-blue-100 to-blue-50 border-b-2 border-blue-300">
                                              <th className="text-left p-3 text-blue-900 font-semibold">🔢 Order</th>
                                              <th className="text-left p-3 text-blue-900 font-semibold">📏 Length</th>
                                              <th className="text-left p-3 text-blue-900 font-semibold">⬅️ Left End</th>
                                              <th className="text-left p-3 text-blue-900 font-semibold">➡️ Right End</th>
                                              <th className="text-left p-3 text-blue-900 font-semibold">🧱 Wall Location</th>
                                              <th className="text-left p-3 text-blue-900 font-semibold">📝 Special Notes</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {room.pieces && room.pieces.map((piece: any, pieceIndex: number) => {
                                              const wallNames = ['Wall 1 (Top)', 'Wall 2 (Right)', 'Wall 3 (Bottom)', 'Wall 4 (Left)'];
                                              const wallLocation = wallNames[pieceIndex % 4];
                                              const cleanLength = piece.length.replace(/['"]/g, '');
                                              
                                              // Color coding for different end types
                                              const getEndBadge = (endType: string) => {
                                                const badges = {
                                                  miter: { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-300', icon: '📐' },
                                                  cope: { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-300', icon: '🔄' },
                                                  square: { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300', icon: '⬜' },
                                                  scribe: { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-300', icon: '✏️' }
                                                };
                                                const badge = badges[endType as keyof typeof badges] || badges.square;
                                                return (
                                                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${badge.bg} ${badge.text} border ${badge.border}`}>
                                                    <span className="mr-1">{badge.icon}</span>
                                                    {endType.charAt(0).toUpperCase() + endType.slice(1)}
                                                  </span>
                                                );
                                              };
                                              
                                              return (
                                                <tr key={piece.id || pieceIndex} className="border-b border-blue-100 hover:bg-blue-25 transition-colors">
                                                  <td className="p-3">
                                                    <div className="flex items-center">
                                                      <div className="bg-gradient-to-br from-yellow-300 to-yellow-400 border border-yellow-600 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold text-yellow-900 mr-2">
                                                        {pieceIndex + 1}
                                                      </div>
                                                      <span className="font-semibold text-blue-900">Piece {pieceIndex + 1}</span>
                                                    </div>
                                                  </td>
                                                  <td className="p-3">
                                                    <span className="font-mono text-blue-900 bg-blue-50 px-2 py-1 rounded border">
                                                      {cleanLength}"
                                                    </span>
                                                  </td>
                                                  <td className="p-3">{getEndBadge(piece.leftEnd)}</td>
                                                  <td className="p-3">{getEndBadge(piece.rightEnd)}</td>
                                                  <td className="p-3">
                                                    <span className="inline-flex items-center px-3 py-1 rounded-lg text-sm font-medium bg-blue-100 text-blue-800 border border-blue-300">
                                                      🧱 {wallLocation}
                                                    </span>
                                                  </td>
                                                  <td className="p-3 text-gray-700">
                                                    {piece.notes ? (
                                                      <span className="inline-flex items-center px-2 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                                                        <span className="mr-1">⚠️</span>
                                                        {piece.notes}
                                                      </span>
                                                    ) : (
                                                      <span className="text-gray-400 italic">No special notes</span>
                                                    )}
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>
                                      
                                      {/* Installation Summary Footer */}
                                      <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-t border-blue-200 px-4 py-3">
                                        <div className="flex items-center justify-between text-sm">
                                          <div className="flex items-center text-blue-700">
                                            <span className="mr-2">📊</span>
                                            <strong>Total Pieces:</strong> {room.pieces?.length || 0}
                                          </div>
                                          <div className="flex items-center text-blue-700">
                                            <span className="mr-2">📐</span>
                                            <strong>Total Linear Feet:</strong> {
                                              room.pieces?.reduce((total: number, piece: any) => {
                                                const length = parseFloat(piece.length.replace(/['"]/g, '')) || 0;
                                                return total + length;
                                              }, 0)?.toFixed(2) || "0.00"
                                            }"
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ));
                              } catch (error) {
                                return <div className="text-blue-600 text-sm">Configuration data not available for visual mapping.</div>;
                              }
                            })()}
                          </div>
                        </div>
                      )}

                      {/* Edit Button for Active Cutlists */}
                      <div className="flex justify-center mb-6">
                        <Button 
                          variant="outline"
                          className="bg-blue-50 border-blue-300 text-blue-700 hover:bg-blue-100"
                          onClick={async () => {
                            const items = await apiRequest("GET", `/api/cutlists/${cutlist.id}/items`);
                            
                            if (cutlist.type === "baseboard") {
                              // Reconstruct baseboard configuration from existing configuration
                              try {
                                const config = JSON.parse(cutlist.configuration || '{}');
                                let baseboardRooms = config.baseboardRooms || [];
                                
                                // Clean up escaped quotes in piece lengths and ensure proper format
                                baseboardRooms = baseboardRooms.map((room: any) => ({
                                  ...room,
                                  pieces: (room.pieces || []).map((piece: any) => ({
                                    ...piece,
                                    // Clean length and ensure it's in the right format for editing
                                    length: piece.length.replace(/\\"|"/g, ''),
                                    leftEnd: piece.leftEnd || 'miter',
                                    rightEnd: piece.rightEnd || 'miter',
                                    notes: piece.notes || ''
                                  }))
                                }));
                                
                                // Extract parameters from first item if available
                                const itemsArray = Array.isArray(items) ? items : Object.values(items);
                                const firstItem = itemsArray[0];
                                let material = firstItem?.material || "Poplar";
                                let profileHeight = firstItem?.width || 5.5;
                                let thickness = firstItem?.thickness?.toString() || "3/4";
                                let baseType = "1_piece";
                                let includeShoe = itemsArray.some(item => item.description?.toLowerCase().includes('shoe'));
                                
                                // Set generator type first, then parameters with delay to ensure form is ready
                                setSelectedGenerator("baseboard");
                                setShowGenerator(true);
                                
                                // Longer timeout to ensure the baseboard generator form is fully rendered
                                setTimeout(() => {
                                  setGeneratorParams({
                                    material,
                                    profileHeight: Number(profileHeight),
                                    thickness,
                                    baseboardRooms, // This contains all rooms with their pieces
                                    baseType,
                                    includeShoe,
                                    capHeight: 1.5,
                                    jobId: cutlist.jobId || null,
                                    editMode: true,
                                    originalCutlistId: cutlist.id,
                                    originalCutlistName: cutlist.name
                                  });
                                }, 200); // Increased timeout for better reliability
                                
                                toast({
                                  title: "Edit Mode Active", 
                                  description: `Loading ${baseboardRooms.length} rooms with all pieces for editing`,
                                });
                              } catch (error) {
                                console.error("EDIT ERROR: Full error details:", error);
                                console.error("EDIT ERROR: Stack trace:", error.stack);
                                toast({
                                  title: "Edit Error",
                                  description: `Error: ${error.message || 'Unknown error'}`,
                                  variant: "destructive"
                                });
                              }
                            } else {
                              // For other cutlist types, open a generic edit mode
                              setGeneratorParams({
                                existingItems: items,
                                jobId: cutlist.jobId,
                                editMode: true,
                                originalCutlistId: cutlist.id,
                                originalCutlistName: cutlist.name
                              });
                              setSelectedGenerator(cutlist.type);
                              setShowGenerator(true);
                              
                              toast({
                                title: "Edit Mode",
                                description: `Loaded ${items.length} existing items for editing`,
                              });
                            }
                          }}
                        >
                          ✏️ Edit Cutlist Configuration
                        </Button>
                      </div>

                      {/* Simple Quantity & Length Summary - Shows for all cutlists */}
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                        <h4 className="text-lg font-semibold text-green-900 mb-3">Quantity & Length Summary</h4>
                        <div className="space-y-3">
                          {items.map((item, index) => (
                            <div key={item.id} className="bg-white border border-green-300 rounded-lg p-4">
                              <div className="flex justify-between items-center">
                                <div className="flex-1">
                                  <p className="text-lg font-semibold text-gray-800">{item.description.replace(/^[^ ]* \d+ - /, '')}</p>
                                </div>
                                <div className="flex items-center space-x-8">
                                  <div className="text-center">
                                    <p className="text-3xl font-bold text-green-600">{item.quantity}</p>
                                    <p className="text-sm text-gray-600">pieces</p>
                                  </div>
                                  <div className="text-center">
                                    <p className="text-3xl font-bold text-green-600 font-mono">{item.length}</p>
                                    <p className="text-sm text-gray-600">length</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <h4 className="text-md font-semibold text-gray-900 mb-3">Detailed Cut List</h4>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Quantity</TableHead>
                              <TableHead>Length</TableHead>
                              <TableHead>Description</TableHead>
                              <TableHead>Width</TableHead>
                              <TableHead>Notes</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {items.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={6} className="text-center text-gray-500">
                                  No items in this cutlist
                                </TableCell>
                              </TableRow>
                            ) : (
                              items.map((item) => (
                                <TableRow key={item.id}>
                                  <TableCell className="font-bold text-lg text-primary">{item.quantity}</TableCell>
                                  <TableCell className="font-bold text-lg text-primary font-mono">{item.length}</TableCell>
                                  <TableCell className="font-medium">{item.description}</TableCell>
                                  <TableCell className="font-mono">{item.width}</TableCell>
                                  <TableCell className="text-sm">{item.notes || "-"}</TableCell>
                                  <TableCell>
                                    <Badge className={`${getItemStatusColor(item.status)} text-white`}>
                                      {getItemStatusLabel(item.status)}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </>
                  )}
                </CardContent>

                <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
                  <div className="text-sm text-gray-600">
                    Progress: {completedItems} of {totalItems} pieces complete
                  </div>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm" onClick={() => {
                      setSelectedCutlistForOptimization(cutlist.id);
                      setShowOptimizer(true);
                    }}>
                      <Scissors size={14} className="mr-1" />
                      {t("optimizeCuts", displayLang)}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => {
                      // Extract generator parameters from cutlist items for coffered ceilings
                      let layoutPreviewSvg = '';
                      let partsDetailSvg = '';
                      
                      if (cutlist.type === 'coffered_ceilings' && items.length > 0) {
                        // Extract configuration from stored config or try to infer from cutlist items
                        const config = cutlist.configuration ? JSON.parse(cutlist.configuration) : {};
                        
                        // For existing cutlists without stored config, try to extract from cutlist items
                        let roomLength = config.roomLength || 200;
                        let roomWidth = config.roomWidth || 200; 
                        let beamWidth = config.beamWidth || 6;
                        let totalBoxes = config.totalBoxes || 9;
                        
                        // For existing cutlists, we can't reliably extract room dimensions from beam pieces
                        // Instead, let's provide a manual input option or use reasonable defaults
                        if (!config.roomLength && items.length > 0) {
                          console.log('DEBUG - No stored configuration found. Using reasonable defaults based on beam pieces.');
                          console.log('DEBUG - Cutlist items found:', 
                            items.map(item => ({ description: item.description, length: item.length, width: item.width, quantity: item.quantity }))
                          );
                          
                          // For coffered ceilings without stored config, we need to make educated guesses
                          // Look for the longest beam pieces to estimate room size
                          const allBeamLengths = items
                            .filter(item => item.description && item.description.toLowerCase().includes('beam'))
                            .map(item => parseFractionalInput(item.length || '0'))
                            .filter(length => length > 0);
                          
                          if (allBeamLengths.length > 0) {
                            // Estimate room dimensions based on beam pieces
                            // Main beams typically span the room length, cross beams span between main beams
                            const maxBeamLength = Math.max(...allBeamLengths);
                            
                            // If we find 100" pieces, likely for a ~200" room (seamed)
                            // If we find 72" pieces, those are probably cross beams for coffer spacing
                            if (maxBeamLength >= 100) {
                              roomLength = maxBeamLength <= 120 ? maxBeamLength * 2 : maxBeamLength; // Double if likely seamed
                              roomWidth = maxBeamLength <= 120 ? maxBeamLength * 2 : maxBeamLength;
                            } else {
                              roomLength = maxBeamLength + 50; // Add buffer for reasonable room size
                              roomWidth = maxBeamLength + 50;
                            }
                            
                            console.log('DEBUG - Estimated room dimensions from beam pieces:', {
                              maxBeamLength,
                              estimatedRoom: { roomLength, roomWidth }
                            });
                          }
                          
                          // Count total coffer boxes if available
                          const cofferBoxItems = items.filter(item => 
                            item.description && (
                              item.description.toLowerCase().includes('coffer box') || 
                              item.description.toLowerCase().includes('panel')
                            )
                          );
                          if (cofferBoxItems.length > 0) {
                            totalBoxes = cofferBoxItems.reduce((sum, item) => sum + (item.quantity || 1), 0);
                          } else {
                            // Default to 9 boxes if no coffer items found
                            totalBoxes = 9;
                          }
                        }
                        

                        
                        // Calculate grid dimensions from total boxes
                        const layoutType = config.layoutType || "square"; // Default to square for inference
                        let boxesPerRow, numberOfRows;
                        if (layoutType === "square") {
                          const sqrtBoxes = Math.sqrt(totalBoxes);
                          boxesPerRow = numberOfRows = Math.round(sqrtBoxes);
                        } else if (layoutType === "rectangular") {
                          boxesPerRow = config.boxesPerRow || 3;
                          numberOfRows = Math.ceil(totalBoxes / boxesPerRow);
                        } else {
                          // Custom grid
                          boxesPerRow = config.boxesPerRow || 3;
                          numberOfRows = config.numberOfRows || 3;
                        }
                        
                        console.log('DEBUG - Shop copy parameter extraction:', {
                          hasStoredConfig: !!cutlist.configuration,
                          configObject: config,
                          extractedFromItems: !config.roomLength,
                          inferredValues: { roomLength, roomWidth, beamWidth, totalBoxes },
                          calculatedGrid: { boxesPerRow, numberOfRows, layoutType },
                          itemsAnalyzed: items.length
                        });
                        
                        // Debug the parsed values vs expected
                        console.log('Shop copy room dimensions:', { roomLength, roomWidth, boxesPerRow, numberOfRows });
                        console.log('Shop copy beam width:', beamWidth);
                        console.log('Expected vs Actual:', {
                          expectedFromConfig: 'roomLength=200, roomWidth=216',
                          actualParsed: `roomLength=${roomLength}, roomWidth=${roomWidth}`
                        });
                        
                        if (roomLength > 0 && roomWidth > 0 && boxesPerRow > 0) {
                          // Generate layout preview SVG (match config preview orientation)
                          const scale = 300 / Math.max(roomLength, roomWidth);
                          const svgWidth = roomWidth * scale;    // Room width goes horizontally (SVG width)
                          const svgHeight = roomLength * scale;  // Room length goes vertically (SVG height)  
                          const beamStroke = Math.max(1, beamWidth * scale * 0.5);
                          
                          const availableWidth = roomWidth - ((boxesPerRow - 1) * beamWidth);   // Width goes horizontal
                          const availableHeight = roomLength - ((numberOfRows - 1) * beamWidth); // Length goes vertical
                          const boxWidth = availableWidth / boxesPerRow;
                          const boxHeight = availableHeight / numberOfRows;
                          
                          let svgElements = '';
                          
                          // Add coffer boxes
                          for (let row = 0; row < numberOfRows; row++) {
                            for (let col = 0; col < boxesPerRow; col++) {
                              const x = col * (boxWidth + beamWidth) * scale;
                              const y = row * (boxHeight + beamWidth) * scale;
                              svgElements += `<rect x="${x}" y="${y}" width="${boxWidth * scale}" height="${boxHeight * scale}" fill="#dbeafe" stroke="#3b82f6" stroke-width="0.5"/>`;
                            }
                          }
                          
                          // Add cross beams (horizontal - shorter, no seams needed)
                          for (let i = 0; i < numberOfRows - 1; i++) {
                            const y = ((i + 1) * boxHeight + i * beamWidth) * scale;
                            svgElements += `<rect x="0" y="${y}" width="${svgWidth}" height="${beamWidth * scale}" fill="#fbbf24" stroke="#f59e0b" stroke-width="0.5"/>`;
                          }
                          
                          // Add main beams (vertical - 200" long, need seams)  
                          for (let i = 0; i < boxesPerRow - 1; i++) {
                            const x = ((i + 1) * boxWidth + i * beamWidth) * scale;
                            svgElements += `<rect x="${x}" y="0" width="${beamWidth * scale}" height="${svgHeight}" fill="#22c55e" stroke="#16a34a" stroke-width="0.5"/>`;
                            
                            // VERTICAL BEAM SEAMING LOGIC
                            const needsSeam = roomLength > 192; // roomLength = 200" main beam length
                            console.log('Shop copy VERTICAL beam seam check:', { roomLength, threshold: 192, needsSeam });
                            if (needsSeam) {
                              // Calculate cross beam center positions to match actual cross beam rendering
                              const horizontalBeamCenters = [];
                              
                              for (let j = 0; j < numberOfRows - 1; j++) {
                                // Cross beam center = cross beam top position + half beam width  
                                const crossBeamTop = ((j + 1) * boxHeight + j * beamWidth) * scale;
                                const crossBeamCenter = crossBeamTop + (beamWidth * scale / 2);
                                horizontalBeamCenters.push(crossBeamCenter);
                              }
                              
                              const svgCenter = svgHeight / 2;
                              let closestIndex = 0;
                              let closestDistance = Math.abs(horizontalBeamCenters[0] - svgCenter);
                              for (let k = 1; k < horizontalBeamCenters.length; k++) {
                                const distance = Math.abs(horizontalBeamCenters[k] - svgCenter);
                                if (distance < closestDistance) {
                                  closestDistance = distance;
                                  closestIndex = k;
                                }
                              }
                              const seamYPosition = horizontalBeamCenters[closestIndex];
                              
                              console.log('Shop copy VERTICAL beam seam:', {
                                boxHeight, beamWidth, numberOfRows, scale,
                                horizontalBeamCenters, svgCenter, seamYPosition, closestIndex,
                                svgHeight
                              });
                              
                              svgElements += `<line x1="${x}" y1="${seamYPosition}" x2="${x + beamWidth * scale}" y2="${seamYPosition}" stroke="#ef4444" stroke-width="3"/>`;
                            }
                          }
                          
                          layoutPreviewSvg = `
                            <div style="page-break-before: always;">
                              <h2>Layout Preview</h2>
                              <div style="margin: 20px 0; text-align: center;">
                                <svg width="${svgWidth + 40}" height="${svgHeight + 40}" style="border: 2px solid #000; background: white;">
                                  <g transform="translate(20, 20)">
                                    ${svgElements}
                                  </g>
                                  <text x="20" y="15" font-family="Arial" font-size="10" font-weight="bold">Room: ${roomLength}" × ${roomWidth}"</text>
                                  <text x="20" y="${svgHeight + 35}" font-family="Arial" font-size="8">Grid: ${boxesPerRow} × ${numberOfRows} boxes | Red lines = Seams</text>
                                </svg>
                              </div>
                            </div>
                          `;
                          
                          // Generate parts detail diagram
                          partsDetailSvg = `
                            <div style="page-break-before: always;">
                              <h2>Parts Detail</h2>
                              <div style="margin: 20px 0;">
                                <h3>Beam Components</h3>
                                <svg width="400" height="200" style="border: 1px solid #ccc; margin: 10px 0;">
                                  <!-- Main beam cross-section -->
                                  <rect x="50" y="50" width="${beamWidth * 8}" height="40" fill="#fbbf24" stroke="#000"/>
                                  <text x="50" y="45" font-size="10">${beamWidth}"</text>
                                  <text x="20" y="75" font-size="10">4"</text>
                                  
                                  <!-- Seamed beam if applicable -->
                                  ${roomLength > 192 || roomWidth > 192 ? `
                                    <text x="50" y="120" font-size="12" font-weight="bold">Seamed Beams (2 pieces per beam):</text>
                                    <rect x="50" y="130" width="60" height="20" fill="#fbbf24" stroke="#000"/>
                                    <rect x="120" y="130" width="60" height="20" fill="#fbbf24" stroke="#000"/>
                                    <line x1="110" y1="125" x2="110" y2="155" stroke="#ef4444" stroke-width="2"/>
                                    <text x="50" y="175" font-size="10">Piece 1 + Piece 2 = Total Length</text>
                                  ` : ''}
                                </svg>
                                
                                <h3>Coffer Box Detail</h3>
                                <svg width="300" height="150" style="border: 1px solid #ccc; margin: 10px 0;">
                                  <rect x="50" y="50" width="80" height="60" fill="#dbeafe" stroke="#3b82f6"/>
                                  <text x="50" y="45" font-size="10">${Math.round(boxWidth * 100) / 100}"</text>
                                  <text x="20" y="85" font-size="10">${Math.round(boxHeight * 100) / 100}"</text>
                                  <text x="50" y="130" font-size="10">Panel fits inside beam frame</text>
                                </svg>
                              </div>
                            </div>
                          `;
                        }
                      }
                      
                      // Generate shop copy for printing
                      const printContent = `
                        <html>
                          <head>
                            <title>Shop Copy - ${cutlist.name}</title>
                            <style>
                              body { font-family: Arial, sans-serif; margin: 20px; }
                              h1 { border-bottom: 2px solid #000; padding-bottom: 10px; }
                              h2 { color: #333; border-bottom: 1px solid #ccc; padding-bottom: 5px; }
                              .header { display: flex; justify-content: space-between; margin-bottom: 20px; }
                              .info { margin-bottom: 10px; }
                              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                              th, td { border: 1px solid #000; padding: 8px; text-align: left; }
                              th { background-color: #f0f0f0; font-weight: bold; }
                              .qty { font-size: 18px; font-weight: bold; text-align: center; }
                              .length { font-family: monospace; font-weight: bold; font-size: 16px; }
                              .description { font-weight: bold; }
                              .footer { margin-top: 30px; border-top: 1px solid #000; padding-top: 20px; }
                              @media print { .no-print { display: none; } }
                            </style>
                          </head>
                          <body>
                            <div class="header">
                              <h1>SHOP COPY - ${cutlist.name}</h1>
                              <div>
                                <div class="info"><strong>Job:</strong> ${getJobName(cutlist.jobId)}</div>
                                <div class="info"><strong>Date:</strong> ${new Date().toLocaleDateString()}</div>
                                <div class="info"><strong>Total Pieces:</strong> ${totalItems}</div>
                              </div>
                            </div>
                            ${layoutPreviewSvg}
                            ${partsDetailSvg}
                            <table>
                              <thead>
                                <tr>
                                  <th width="8%">QTY</th>
                                  <th width="12%">LENGTH</th>
                                  <th width="40%">DESCRIPTION</th>
                                  <th width="10%">WIDTH</th>
                                  <th width="10%">THICKNESS</th>
                                  <th width="20%">NOTES</th>
                                </tr>
                              </thead>
                              <tbody>
                                ${items.map(item => `
                                  <tr>
                                    <td class="qty">${item.quantity}</td>
                                    <td class="length">${item.length}</td>
                                    <td class="description">${item.description}</td>
                                    <td>${item.width || '-'}</td>
                                    <td>${item.thickness || '-'}</td>
                                    <td style="font-size: 10px;">${item.notes || '-'}</td>
                                  </tr>
                                `).join('')}
                              </tbody>
                            </table>
                            <div class="footer">
                              <div><strong>Notes:</strong></div>
                              <div style="height: 80px; border: 1px solid #ccc; margin-top: 10px;"></div>
                              <div style="margin-top: 20px;">
                                <div style="display: flex; justify-content: space-between;">
                                  <span>Shop Foreman: ____________________</span>
                                  <span>Date Started: ____________________</span>
                                  <span>Date Completed: ____________________</span>
                                </div>
                              </div>
                            </div>
                          </body>
                        </html>
                      `;
                      
                      const printWindow = window.open('', '_blank');
                      if (printWindow) {
                        printWindow.document.write(printContent);
                        printWindow.document.close();
                        printWindow.focus();
                        setTimeout(() => {
                          printWindow.print();
                        }, 250);
                      }
                    }}>
                      <Printer size={14} className="mr-1" />
                      {t("printShopCopy", displayLang)}
                    </Button>
                    <Button size="sm" className="bg-primary hover:bg-primary-dark" onClick={() => {
                      // Determine the generator type from cutlist type
                      const generatorMap: Record<string, string> = {
                        'door_trim': 'door_trim',
                        'window_trim': 'window_trim',
                        'baseboard': 'baseboard',
                        'crown_moulding': 'crown_moulding',
                        'wall_paneling': 'wall_paneling',
                        'coffered_ceilings': 'coffered_ceilings',
                        'closets': 'closets'
                      };
                      
                      const generatorType = generatorMap[cutlist.type] || 'door_trim';
                      
                      // Pre-populate generator parameters based on existing cutlist
                      const items = cutlistItems[cutlist.id] || [];
                      const presetParams: Record<string, any> = {
                        jobId: cutlist.jobId || "",
                      };
                      
                      // Extract parameters from cutlist items for door trim
                      if (generatorType === 'door_trim' && items.length > 0) {
                        // Try to extract door information from existing items
                        const doors: any[] = [];
                        const doorMap = new Map();
                        
                        items.forEach(item => {
                          const doorMatch = item.description.match(/^(.+?) - (Head Casing|Side Casings)/);
                          if (doorMatch) {
                            const doorName = doorMatch[1];
                            const pieceType = doorMatch[2];
                            
                            if (!doorMap.has(doorName)) {
                              doorMap.set(doorName, {
                                label: doorName,
                                jamb: { width: 36, height: 82.125 }, // Default values
                                quantity: 1
                              });
                            }
                          }
                        });
                        
                        presetParams.doors = Array.from(doorMap.values());
                        
                        // Extract material and thickness from items
                        const firstItem = items[0];
                        if (firstItem.thickness) {
                          presetParams.casingThickness = firstItem.thickness;
                        }
                        if (firstItem.notes) {
                          const materialMatch = firstItem.notes.match(/material[:\s]+([^\-,\n]+)/i);
                          if (materialMatch) {
                            presetParams.material = materialMatch[1].trim();
                          }
                        }
                      }
                      
                      // Extract parameters from cutlist items for coffered ceilings
                      if (generatorType === 'coffered_ceilings' && items.length > 0) {
                        // Parse cutlist name for room dimensions
                        const nameMatch = cutlist.name.match(/(\d+)["']?\s*x\s*(\d+)["']?/);
                        if (nameMatch) {
                          presetParams.roomLength = parseInt(nameMatch[1]);
                          presetParams.roomWidth = parseInt(nameMatch[2]);
                          presetParams.roomLengthInput = nameMatch[1];
                          presetParams.roomWidthInput = nameMatch[2];
                        }
                        
                        // Extract beam dimensions from items
                        const mainBeamItem = items.find(item => item.description.includes('Main Beam') || item.description.includes('Beam -'));
                        if (mainBeamItem) {
                          const width = typeof mainBeamItem.width === 'string' ? parseFractionalInput(mainBeamItem.width) : parseFloat(mainBeamItem.width || '0') || 0;
                          const depth = typeof mainBeamItem.thickness === 'string' ? parseFractionalInput(mainBeamItem.thickness) : parseFloat(mainBeamItem.thickness || '0') || 0;
                          presetParams.beamWidth = width;
                          presetParams.beamDepth = depth;
                          presetParams.beamWidthInput = formatDimensionDisplay(width);
                          presetParams.beamDepthInput = formatDimensionDisplay(depth);
                        }
                        
                        // Extract grid configuration from cross beam quantities
                        const crossBeamItem = items.find(item => item.description.includes('Cross Beam'));
                        if (crossBeamItem) {
                          // Calculate boxes per row from cross beam quantity
                          const totalAssemblies = crossBeamItem.quantity / 2; // sides are quantity * 2
                          const boxesPerRow = Math.round((1 + Math.sqrt(1 + 4 * totalAssemblies)) / 2);
                          presetParams.boxesPerRow = boxesPerRow;
                          presetParams.numberOfRows = boxesPerRow;
                          presetParams.totalBoxes = boxesPerRow * boxesPerRow;
                          presetParams.layoutType = "square";
                        }
                        
                        // Extract beam profile from item descriptions
                        if (items.some(item => item.description.includes('Mitered'))) {
                          presetParams.beamProfile = 'mitered';
                        } else if (items.some(item => item.notes?.includes('rabbet'))) {
                          presetParams.beamProfile = 'recessed_up';
                        } else {
                          presetParams.beamProfile = 'recessed_down';
                        }
                        
                        // Extract material from first item
                        const firstItem = items[0];
                        if (firstItem?.material) {
                          presetParams.beamMaterial = firstItem.material;
                        }
                        
                        // Check for perimeter beams
                        const hasPerimeterBeam = items.some(item => 
                          item.description.includes('Perimeter') || 
                          item.description.includes('Corner Block')
                        );
                        presetParams.includePerimeterBeam = hasPerimeterBeam;
                        
                        // Extract perimeter beam dimensions if they exist
                        const perimeterBeamItem = items.find(item => item.description.includes('Perimeter Beam'));
                        if (perimeterBeamItem) {
                          const perimWidth = typeof perimeterBeamItem.width === 'string' ? parseFractionalInput(perimeterBeamItem.width) : parseFloat(perimeterBeamItem.width || '0') || presetParams.beamWidth;
                          const perimDepth = typeof perimeterBeamItem.thickness === 'string' ? parseFractionalInput(perimeterBeamItem.thickness) : parseFloat(perimeterBeamItem.thickness || '0') || presetParams.beamDepth;
                          presetParams.perimeterBeamWidth = perimWidth;
                          presetParams.perimeterBeamDepth = perimDepth;
                          presetParams.perimeterBeamWidthInput = formatDimensionDisplay(perimWidth);
                          presetParams.perimeterBeamDepthInput = formatDimensionDisplay(perimDepth);
                        }
                      }
                      
                      // Extract parameters from cutlist items for closets
                      if (generatorType === 'closets' && items.length > 0) {
                        // Extract closet parameters from items
                        const sideItem = items.find(item => item.description.includes('Left/Right Sides'));
                        if (sideItem) {
                          const height = typeof sideItem.length === 'string' ? parseFractionalInput(sideItem.length) : parseFloat(sideItem.length || '0') || 0;
                          const depth = typeof sideItem.width === 'string' ? parseFractionalInput(sideItem.width) : parseFloat(sideItem.width || '0') || 0;
                          presetParams.closetHeight = height;
                          presetParams.closetDepth = depth;
                          presetParams.closetHeightInput = formatDimensionDisplay(height);
                          presetParams.closetDepthInput = formatDimensionDisplay(depth);
                        }
                        
                        const topBottomItem = items.find(item => item.description.includes('Top/Bottom'));
                        if (topBottomItem) {
                          const adjustedWidth = typeof topBottomItem.length === 'string' ? parseFractionalInput(topBottomItem.length) : parseFloat(topBottomItem.length || '0') || 0;
                          // Add back the side thickness to get original width
                          const thickness = 0.75; // Default thickness
                          const width = adjustedWidth + (2 * thickness);
                          presetParams.closetWidth = width;
                          presetParams.closetWidthInput = formatDimensionDisplay(width);
                        }
                        
                        // Determine closet type
                        const hasShelf = items.some(item => item.description.includes('Shelf'));
                        const hasPole = items.some(item => item.description.includes('Pole'));
                        presetParams.closetType = hasPole ? "shelf_and_pole" : "linen_closet";
                        
                        // Count shelves
                        const shelfItems = items.filter(item => item.description.includes('Shelf') && !item.description.includes('Top Shelf'));
                        presetParams.shelfCount = shelfItems.length;
                        
                        // Extract materials
                        const firstItem = items[0];
                        if (firstItem?.material) {
                          presetParams.material = firstItem.material;
                        }
                        
                        // Count closets
                        const closetNumbers = items.map(item => {
                          const match = item.description.match(/Closet (\d+)/);
                          return match ? parseInt(match[1]) : 1;
                        });
                        presetParams.closetCount = Math.max(...closetNumbers, 1);
                      }
                      
                      setSelectedGenerator(generatorType);
                      setGeneratorParams(presetParams);
                      setActiveTab("configure");
                      setShowGenerator(true);
                    }}>
                      <Edit size={14} className="mr-1" />
                      Edit
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>



      {/* Algorithm Generator Dialog */}
      <Dialog open={showGenerator} onOpenChange={setShowGenerator}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Intelligent Cutlist Generator</DialogTitle>
            <DialogDescription>
              Configure and generate precise cutlists for interior trim work with intelligent material calculations.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="flex w-full flex-wrap gap-1 h-auto p-2 sm:grid sm:grid-cols-2 sm:h-10 sm:p-1">
              <TabsTrigger value="select" className="flex-1 min-w-[100px] text-xs sm:text-sm">Select Type</TabsTrigger>
              <TabsTrigger value="configure" disabled={!selectedGenerator} className="flex-1 min-w-[140px] text-xs sm:text-sm">Configure & Generate</TabsTrigger>
            </TabsList>

            <TabsContent value="select" className="space-y-4">
              <p className="text-gray-600">Choose the type of millwork to generate a cutlist for:</p>
              
              {/* Interior Trim Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <span>{cutlistCategories.interior_trim.icon}</span>
                  {cutlistCategories.interior_trim.name}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {cutlistCategories.interior_trim.types.map((type) => {
                    const IconComponent = type.id === "door_trim" ? Home :
                                        type.id === "crown_moulding" ? Crown :
                                        type.id === "coffered_ceilings" ? Grid :
                                        type.id === "baseboard" ? Layers :
                                        type.id === "wall_paneling" ? Package :
                                        type.id === "closets" ? Settings :
                                        type.id === "window_trim" ? Ruler : Package;
                    
                    const description = type.id === "door_trim" ? "Door trim, cased openings and pocket door jambs" :
                                      type.id === "crown_moulding" ? "Calculate crown molding for room perimeter with waste" :
                                      type.id === "coffered_ceilings" ? "Beams and panels for coffered ceiling systems" :
                                      type.id === "baseboard" ? "Room perimeter baseboard with door cutouts" :
                                      type.id === "wall_paneling" ? "Wainscoting or full wall paneling systems" :
                                      type.id === "closets" ? "Closet shelving and cabinet organization systems" :
                                      type.id === "window_trim" ? "Window casing and apron trim calculations" : "Custom millwork calculations";
                    
                    return (
                      <Card 
                        key={type.id} 
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          selectedGenerator === type.id ? 'ring-2 ring-primary' : ''
                        }`}
                        onClick={() => setSelectedGenerator(type.id)}
                        onDoubleClick={() => {
                          setSelectedGenerator(type.id);
                          setActiveTab("configure");
                        }}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                              <IconComponent className="text-primary" size={20} />
                            </div>
                            <h4 className="font-semibold">{type.name}</h4>
                          </div>
                          <p className="text-sm text-gray-600 select-none">{description}</p>
                          <p className="text-xs text-gray-400 mt-2 select-none">Double-click to configure</p>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>


            </TabsContent>

            <TabsContent value="configure" className="space-y-4">
              {selectedGenerator === "door_trim" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Door Trim Configuration</h3>
                  <p className="text-sm text-gray-600">Door trim, cased openings and pocket door jambs</p>
                  
                  {/* Multiple Doors Section */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Door Configurations</h4>
                      <Button 
                        type="button"
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          const doors = generatorParams.doors || [];
                          setGeneratorParams(prev => ({
                            ...prev, 
                            doors: [...doors, {
                              id: Date.now(),
                              label: `Door ${doors.length + 1}`,
                              quantity: 1,
                              jambWidth: 36,
                              jambHeight: 82.125,
                              jambWidthInput: "36",
                              jambHeightInput: "82 1/8"
                            }]
                          }));
                        }}
                      >
                        <Plus size={14} className="mr-1" />
                        Add Door
                      </Button>
                    </div>
                    
                    {/* Door List */}
                    <div className="space-y-4">
                      {(generatorParams.doors || []).map((door: any, index: number) => (
                        <div key={door.id} className="border rounded p-3 space-y-3 bg-gray-50">
                          <div className="flex items-center justify-between">
                            <h5 className="font-medium text-sm">Door {index + 1}</h5>
                            <Button 
                              type="button"
                              variant="ghost" 
                              size="sm"
                              onClick={() => {
                                const doors = generatorParams.doors || [];
                                setGeneratorParams(prev => ({
                                  ...prev, 
                                  doors: doors.filter((d: any) => d.id !== door.id)
                                }));
                              }}
                            >
                              <X size={14} />
                            </Button>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div>
                              <Label className="text-sm">Door Label</Label>
                              <Input 
                                value={door.label || ""} 
                                onChange={(e) => {
                                  const doors = generatorParams.doors || [];
                                  setGeneratorParams(prev => ({
                                    ...prev, 
                                    doors: doors.map((d: any) => d.id === door.id ? {...d, label: e.target.value} : d)
                                  }));
                                }}
                                placeholder="e.g., Front Door"
                                className="text-sm"
                              />
                            </div>
                            <div>
                              <Label className="text-sm">Quantity</Label>
                              <Input 
                                type="number"
                                min="1"
                                value={door.quantity || 1} 
                                onChange={(e) => {
                                  const doors = generatorParams.doors || [];
                                  setGeneratorParams(prev => ({
                                    ...prev, 
                                    doors: doors.map((d: any) => d.id === door.id ? {...d, quantity: parseInt(e.target.value) || 1} : d)
                                  }));
                                }}
                                placeholder="1"
                                className="text-sm"
                              />
                            </div>
                            <div>
                              <Label className="text-sm">Jamb Width (inches)</Label>
                              <Input 
                                value={door.jambWidthInput || ""} 
                                onChange={(e) => {
                                  const parsed = parseFractionalInput(e.target.value);
                                  const doors = generatorParams.doors || [];
                                  setGeneratorParams(prev => ({
                                    ...prev, 
                                    doors: doors.map((d: any) => d.id === door.id ? {
                                      ...d, 
                                      jambWidthInput: e.target.value,
                                      jambWidth: parsed
                                    } : d)
                                  }));
                                }}
                                placeholder="e.g., 2 6, 3 0"
                                className="text-sm"
                              />
                            </div>
                            <div>
                              <Label className="text-sm">Jamb Height (inches)</Label>
                              <Input 
                                value={door.jambHeightInput || ""} 
                                onChange={(e) => {
                                  const parsed = parseFractionalInput(e.target.value);
                                  const doors = generatorParams.doors || [];
                                  setGeneratorParams(prev => ({
                                    ...prev, 
                                    doors: doors.map((d: any) => d.id === door.id ? {
                                      ...d, 
                                      jambHeightInput: e.target.value,
                                      jambHeight: parsed
                                    } : d)
                                  }));
                                }}
                                placeholder="e.g., 6 8, 7 1/4"
                                className="text-sm"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* Add first door if none exist */}
                    {(!generatorParams.doors || generatorParams.doors.length === 0) && (
                      <div className="text-center py-4">
                        <p className="text-sm text-gray-500 mb-2">No doors added yet</p>
                        <Button 
                          type="button"
                          variant="outline" 
                          onClick={() => {
                            setGeneratorParams(prev => ({
                              ...prev, 
                              doors: [{
                                id: Date.now(),
                                label: "Door 1",
                                quantity: 1,
                                jambWidth: 36,
                                jambHeight: 82.125,
                                jambWidthInput: "36",
                                jambHeightInput: "82 1/8"
                              }]
                            }));
                          }}
                        >
                          <Plus size={14} className="mr-1" />
                          Add First Door
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  {/* Shared Settings */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Shared Settings (Applied to All Doors)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label>Casing Width (inches) * <span className="text-xs text-gray-500">(accepts fractions: 3 1/2, 2 1/4, etc.)</span></Label>
                      <Input 
                        value={generatorParams.casingWidthInput || formatDimensionDisplay(generatorParams.casingWidth || 3.5)} 
                        onChange={(e) => {
                          const parsed = parseFractionalInput(e.target.value);
                          setGeneratorParams(prev => ({
                            ...prev, 
                            casingWidthInput: e.target.value,
                            casingWidth: parsed
                          }));
                        }}
                        placeholder="e.g., 3 1/2, 2 1/4"
                      />
                    </div>
                    <div>
                      <Label>Casing Type <span className="text-xs text-gray-500">(optional)</span></Label>
                      <Input 
                        type="text" 
                        value={generatorParams.casingType || ""} 
                        onChange={(e) => {
                          setGeneratorParams(prev => ({
                            ...prev, 
                            casingType: e.target.value
                          }));
                        }}
                        placeholder="e.g., Colonial, Ranch, Contemporary"
                      />
                    </div>
                    <div>
                      <Label>Door Reveal (inches) * <span className="text-xs text-gray-500">(accepts fractions: 5/16, 1/4, etc.)</span></Label>
                      <Input 
                        value={generatorParams.doorRevealInput || formatDimensionDisplay(generatorParams.doorReveal || 0.3125)} 
                        onChange={(e) => {
                          const parsed = parseFractionalInput(e.target.value);
                          setGeneratorParams(prev => ({
                            ...prev, 
                            doorRevealInput: e.target.value,
                            doorReveal: parsed
                          }));
                        }}
                        placeholder="e.g., 5/16, 1/4"
                      />
                    </div>
                    </div>
                  
                  {/* Cap Detail Options */}
                  <div className="space-y-4">
                    <h4 className="font-medium">Cap Detail (Optional)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label>Cap Detail Type</Label>
                        <Select value={generatorParams.capDetail || "none"} onValueChange={(value) => setGeneratorParams(prev => ({...prev, capDetail: value}))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select cap detail" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No Cap Detail</SelectItem>
                            <SelectItem value="backband">Backband</SelectItem>
                            <SelectItem value="crown_cap">Crown Cap</SelectItem>
                            <SelectItem value="stepped_cap">Stepped Cap</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {generatorParams.capDetail && generatorParams.capDetail !== "none" && (
                        <>
                          <div>
                            <Label>Cap Width (inches) <span className="text-xs text-gray-500">(accepts fractions)</span></Label>
                            <Input 
                              value={generatorParams.capWidthInput || formatDimensionDisplay(generatorParams.capWidth || 0)} 
                              onChange={(e) => {
                                const parsed = parseFractionalInput(e.target.value);
                                setGeneratorParams(prev => ({
                                  ...prev, 
                                  capWidthInput: e.target.value,
                                  capWidth: parsed
                                }));
                              }}
                              placeholder="e.g., 1/2, 3/4"
                            />
                          </div>
                          <div>
                            <Label>Head Reveal (inches) <span className="text-xs text-gray-500">(for cap detail)</span></Label>
                            <Input 
                              value={generatorParams.headRevealInput || formatDimensionDisplay(generatorParams.headReveal || 0)} 
                              onChange={(e) => {
                                const parsed = parseFractionalInput(e.target.value);
                                setGeneratorParams(prev => ({
                                  ...prev, 
                                  headRevealInput: e.target.value,
                                  headReveal: parsed
                                }));
                              }}
                              placeholder="e.g., 1/8, 1/4"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  </div>



                  {/* Casing Details */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Casing Details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Casing Joint Type</Label>
                        <Select value={generatorParams.casingJointType || "mitered"} onValueChange={(value) => setGeneratorParams(prev => ({...prev, casingJointType: value}))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select joint type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="mitered">Mitered</SelectItem>
                            <SelectItem value="square">Square Cut</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {/* Square Cut Head Reveal Option */}
                      {generatorParams.casingJointType === "square" && (
                        <div>
                          <Label>Head Reveal <span className="text-xs text-gray-500">(optional - extends head past legs)</span></Label>
                          <Input 
                            value={generatorParams.squareHeadRevealInput || ""} 
                            onChange={(e) => {
                              const parsed = parseFractionalInput(e.target.value);
                              setGeneratorParams(prev => ({
                                ...prev, 
                                squareHeadRevealInput: e.target.value,
                                squareHeadReveal: parsed
                              }));
                            }}
                            placeholder="e.g., 1/8, 1/4, 1/2"
                          />
                        </div>
                      )}
                      <div>
                        <Label>Joint Fastening</Label>
                        <Select value={generatorParams.jointMethod || "pocket_screws"} onValueChange={(value) => setGeneratorParams(prev => ({...prev, jointMethod: value}))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select joint method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pocket_screws">Pocket Screws</SelectItem>
                            <SelectItem value="biscuits">Biscuit Joints</SelectItem>
                            <SelectItem value="both">Both (Pocket Screws + Biscuits)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>



                  {/* Plinth Blocks */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Plinth Blocks (Optional)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="usePlinthBlocks"
                          checked={generatorParams.usePlinthBlocks || false}
                          onChange={(e) => setGeneratorParams(prev => ({...prev, usePlinthBlocks: e.target.checked}))}
                          className="rounded"
                        />
                        <Label htmlFor="usePlinthBlocks">Use Plinth Blocks</Label>
                      </div>
                      <div>
                        <Label>Plinth Height (inches) <span className="text-xs text-gray-500">(fractions: 5 1/2, 6, etc.)</span></Label>
                        <Input 
                          value={generatorParams.plinthHeightInput || formatDimensionDisplay(generatorParams.plinthHeight || 0)} 
                          onChange={(e) => {
                            const parsed = parseFractionalInput(e.target.value);
                            setGeneratorParams(prev => ({
                              ...prev, 
                              plinthHeightInput: e.target.value,
                              plinthHeight: parsed
                            }));
                          }}
                          placeholder="e.g., 5 1/2, 6"
                          disabled={!generatorParams.usePlinthBlocks}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedGenerator === "crown_moulding" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Crown Molding Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Room Length (feet) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.roomLength || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, roomLength: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Room Width (feet) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.roomWidth || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, roomWidth: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Molding Profile</Label>
                      <Input 
                        value={generatorParams.moldingProfile || "4-1/4"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, moldingProfile: e.target.value}))}
                      />
                    </div>
                    <div>
                      <Label>Material</Label>
                      <Input 
                        value={generatorParams.material || "Poplar"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, material: e.target.value}))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedGenerator === "coffered_ceilings" && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold">Coffered Ceiling Configuration</h3>
                  
                  {/* Room Dimensions */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Room Dimensions</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Room Length (inches) * <span className="text-xs text-gray-500">(accepts fractions: 150, 12 6, 10 3/4)</span></Label>
                        <Input 
                          value={generatorParams.roomLengthInput || formatDimensionDisplay(generatorParams.roomLength || 0)} 
                          onChange={(e) => {
                            const parsed = parseFractionalInput(e.target.value);
                            setGeneratorParams(prev => ({
                              ...prev, 
                              roomLengthInput: e.target.value,
                              roomLength: parsed
                            }));
                          }}
                          placeholder="e.g., 180, 15 0, 12 6"
                        />
                      </div>
                      <div>
                        <Label>Room Width (inches) * <span className="text-xs text-gray-500">(accepts fractions: 150, 12 6, 10 3/4)</span></Label>
                        <Input 
                          value={generatorParams.roomWidthInput || formatDimensionDisplay(generatorParams.roomWidth || 0)} 
                          onChange={(e) => {
                            const parsed = parseFractionalInput(e.target.value);
                            setGeneratorParams(prev => ({
                              ...prev, 
                              roomWidthInput: e.target.value,
                              roomWidth: parsed
                            }));
                          }}
                          placeholder="e.g., 180, 15 0, 12 6"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Coffer Layout */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Coffer Layout Configuration</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Total Number of Boxes *</Label>
                        <Input 
                          type="number" 
                          value={generatorParams.totalBoxes || ""} 
                          onChange={(e) => {
                            const total = parseInt(e.target.value) || 0;
                            setGeneratorParams(prev => ({...prev, totalBoxes: total}));
                          }}
                          placeholder="e.g., 9"
                        />
                      </div>
                      <div>
                        <Label>Layout Type</Label>
                        <Select 
                          value={generatorParams.layoutType || "square"} 
                          onValueChange={(value) => setGeneratorParams(prev => ({...prev, layoutType: value}))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select layout" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="square">Square Grid (3x3, 4x4, etc.)</SelectItem>
                            <SelectItem value="rectangular">Rectangular Grid</SelectItem>
                            <SelectItem value="custom">Custom Grid</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Grid Configuration */}
                    {generatorParams.layoutType === "rectangular" && (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Boxes Per Row</Label>
                          <Input 
                            type="number" 
                            value={generatorParams.boxesPerRow || ""} 
                            onChange={(e) => setGeneratorParams(prev => ({...prev, boxesPerRow: parseInt(e.target.value)}))}
                            placeholder="e.g., 3"
                          />
                        </div>
                        <div>
                          <Label>Number of Rows</Label>
                          <Input 
                            type="number" 
                            value={generatorParams.numberOfRows || ""} 
                            onChange={(e) => setGeneratorParams(prev => ({...prev, numberOfRows: parseInt(e.target.value)}))}
                            placeholder="e.g., 3"
                          />
                        </div>
                      </div>
                    )}

                    {generatorParams.layoutType === "custom" && (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Boxes Per Row</Label>
                          <Input 
                            type="number" 
                            value={generatorParams.boxesPerRow || ""} 
                            onChange={(e) => setGeneratorParams(prev => ({...prev, boxesPerRow: parseInt(e.target.value)}))}
                            placeholder="e.g., 4"
                          />
                        </div>
                        <div>
                          <Label>Number of Rows</Label>
                          <Input 
                            type="number" 
                            value={generatorParams.numberOfRows || ""} 
                            onChange={(e) => setGeneratorParams(prev => ({...prev, numberOfRows: parseInt(e.target.value)}))}
                            placeholder="e.g., 2"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Beam Configuration */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Beam Specifications</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Beam Width (inches) * <span className="text-xs text-gray-500">(accepts fractions: 6, 5 1/2, 4 3/4)</span></Label>
                        <Input 
                          value={generatorParams.beamWidthInput || formatDimensionDisplay(generatorParams.beamWidth || 0)} 
                          onChange={(e) => {
                            const parsed = parseFractionalInput(e.target.value);
                            setGeneratorParams(prev => ({
                              ...prev, 
                              beamWidthInput: e.target.value,
                              beamWidth: parsed
                            }));
                          }}
                          placeholder="e.g., 6, 5 1/2, 4 3/4"
                        />
                      </div>
                      <div>
                        <Label>Beam Depth (inches) * <span className="text-xs text-gray-500">(accepts fractions: 4, 3 1/2, 2 1/4)</span></Label>
                        <Input 
                          value={generatorParams.beamDepthInput || formatDimensionDisplay(generatorParams.beamDepth || 0)} 
                          onChange={(e) => {
                            const parsed = parseFractionalInput(e.target.value);
                            setGeneratorParams(prev => ({
                              ...prev, 
                              beamDepthInput: e.target.value,
                              beamDepth: parsed
                            }));
                          }}
                          placeholder="e.g., 4, 3 1/2, 2 1/4"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Beam Material</Label>
                        <Input 
                          value={generatorParams.beamMaterial || "Poplar"} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, beamMaterial: e.target.value}))}
                          placeholder="e.g., Pine, Oak, Poplar"
                        />
                      </div>
                      <div>
                        <Label>Panel Material</Label>
                        <Input 
                          value={generatorParams.panelMaterial || "MDF"} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, panelMaterial: e.target.value}))}
                          placeholder="e.g., MDF, Plywood, Drywall"
                        />
                      </div>
                    </div>
                    
                    {/* Beam Construction Profile */}
                    <div>
                      <Label>Beam Construction Profile</Label>
                      <Select 
                        value={generatorParams.beamProfile || "recessed_up"} 
                        onValueChange={(value) => setGeneratorParams(prev => ({...prev, beamProfile: value}))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select beam profile" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mitered">Mitered Joints (traditional)</SelectItem>
                          <SelectItem value="recessed_up">Bottom Recessed Up 1/4" from Sides</SelectItem>
                          <SelectItem value="recessed_down">Bottom Recessed Down from Sides</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-gray-500 mt-1">
                        {(generatorParams.beamProfile === "recessed_up" || !generatorParams.beamProfile) && "Bottom beam piece recessed up 1/4\" from side pieces for shadow lines"}
                        {generatorParams.beamProfile === "mitered" && "Traditional mitered beam joints at intersections"}
                        {generatorParams.beamProfile === "recessed_down" && "Bottom beam piece extends down below side pieces for layered look"}
                      </p>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          id="includePerimeterBeam"
                          checked={generatorParams.includePerimeterBeam === true}
                          onCheckedChange={(checked) => setGeneratorParams(prev => ({...prev, includePerimeterBeam: checked}))}
                        />
                        <Label htmlFor="includePerimeterBeam" className="text-sm">Include perimeter beam around ceiling edge</Label>
                      </div>
                      
                      {generatorParams.includePerimeterBeam === true && (
                        <div className="ml-6 grid grid-cols-2 gap-4">
                          <div>
                            <Label>Perimeter Beam Type</Label>
                            <Select 
                              value={generatorParams.perimeterBeamType || "full"} 
                              onValueChange={(value) => setGeneratorParams(prev => ({...prev, perimeterBeamType: value}))}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select beam type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="full">Full Beam (same size as grid beams)</SelectItem>
                                <SelectItem value="half">Half Beam (half the width)</SelectItem>
                                <SelectItem value="custom">Custom Size</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          {generatorParams.perimeterBeamType === "custom" && (
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label>Perimeter Beam Width (inches) <span className="text-xs text-gray-500">(accepts fractions)</span></Label>
                                <Input 
                                  value={generatorParams.perimeterBeamWidthInput || formatDimensionDisplay(generatorParams.perimeterBeamWidth || 0)} 
                                  onChange={(e) => {
                                    const parsed = parseFractionalInput(e.target.value);
                                    setGeneratorParams(prev => ({
                                      ...prev, 
                                      perimeterBeamWidthInput: e.target.value,
                                      perimeterBeamWidth: parsed
                                    }));
                                  }}
                                  placeholder="e.g., 3, 2 1/2, 3 3/4"
                                />
                              </div>
                              <div>
                                <Label>Perimeter Beam Depth (inches) <span className="text-xs text-gray-500">(accepts fractions)</span></Label>
                                <Input 
                                  value={generatorParams.perimeterBeamDepthInput || formatDimensionDisplay(generatorParams.perimeterBeamDepth || 0)} 
                                  onChange={(e) => {
                                    const parsed = parseFractionalInput(e.target.value);
                                    setGeneratorParams(prev => ({
                                      ...prev, 
                                      perimeterBeamDepthInput: e.target.value,
                                      perimeterBeamDepth: parsed
                                    }));
                                  }}
                                  placeholder="e.g., 4, 3 1/2, 2 3/4"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      <div className="space-y-3">
                        <h5 className="font-medium text-sm">Trim Options</h5>
                        
                        {/* Fascia Trim */}
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="includeFasciaTrim"
                            checked={generatorParams.includeFasciaTrim || false}
                            onCheckedChange={(checked) => setGeneratorParams(prev => ({...prev, includeFasciaTrim: checked}))}
                          />
                          <Label htmlFor="includeFasciaTrim" className="text-sm">Include fascia trim on beam sides</Label>
                        </div>
                        
                        {generatorParams.includeFasciaTrim && (
                          <div className="ml-6 grid grid-cols-2 gap-4">
                            <div>
                              <Label>Fascia Height (inches)</Label>
                              <Input 
                                type="number" 
                                step="0.25"
                                value={generatorParams.fasciaHeight || "4"} 
                                onChange={(e) => setGeneratorParams(prev => ({...prev, fasciaHeight: parseFloat(e.target.value)}))}
                                placeholder="4"
                              />
                            </div>
                            <div>
                              <Label>Fascia Thickness</Label>
                              <Input 
                                value={generatorParams.fasciaThickness || "3/4"} 
                                onChange={(e) => setGeneratorParams(prev => ({...prev, fasciaThickness: e.target.value}))}
                                placeholder="3/4"
                              />
                            </div>
                          </div>
                        )}

                        {/* Crown Moulding */}
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="includeCrownMoulding"
                            checked={generatorParams.includeCrownMoulding || false}
                            onCheckedChange={(checked) => setGeneratorParams(prev => ({...prev, includeCrownMoulding: checked}))}
                          />
                          <Label htmlFor="includeCrownMoulding" className="text-sm">Include crown moulding inside coffer boxes</Label>
                        </div>
                        
                        {generatorParams.includeCrownMoulding && (
                          <div className="ml-6 grid grid-cols-2 gap-4">
                            <div>
                              <Label>Wall Coverage (inches)</Label>
                              <Input 
                                type="number" 
                                step="0.25"
                                value={generatorParams.crownWallCoverage || "3.25"} 
                                onChange={(e) => setGeneratorParams(prev => ({...prev, crownWallCoverage: parseFloat(e.target.value)}))}
                                placeholder="3.25"
                              />
                            </div>
                            <div>
                              <Label>Ceiling Coverage (inches)</Label>
                              <Input 
                                type="number" 
                                step="0.25"
                                value={generatorParams.crownCeilingCoverage || "3.25"} 
                                onChange={(e) => setGeneratorParams(prev => ({...prev, crownCeilingCoverage: parseFloat(e.target.value)}))}
                                placeholder="3.25"
                              />
                            </div>
                          </div>
                        )}

                        {/* Ceiling Trim */}
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="includeCeilingTrim"
                            checked={generatorParams.includeCeilingTrim || false}
                            onCheckedChange={(checked) => setGeneratorParams(prev => ({...prev, includeCeilingTrim: checked}))}
                          />
                          <Label htmlFor="includeCeilingTrim" className="text-sm">Include additional ceiling trim layer</Label>
                        </div>
                        
                        {generatorParams.includeCeilingTrim && (
                          <div className="ml-6 space-y-3">
                            <div>
                              <Label>Ceiling Trim Type</Label>
                              <Select 
                                value={generatorParams.ceilingTrimType || "flatstock"} 
                                onValueChange={(value) => setGeneratorParams(prev => ({...prev, ceilingTrimType: value}))}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select trim type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="flatstock">Flat Stock Only</SelectItem>
                                  <SelectItem value="flatstock_panel">Flat Stock + Panel Moulding</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Label>Flat Stock Width (inches)</Label>
                                <Input 
                                  type="number" 
                                  step="0.25"
                                  value={generatorParams.flatStockWidth || "3"} 
                                  onChange={(e) => setGeneratorParams(prev => ({...prev, flatStockWidth: parseFloat(e.target.value)}))}
                                  placeholder="3"
                                />
                              </div>
                              <div>
                                <Label>Flat Stock Thickness</Label>
                                <Input 
                                  value={generatorParams.flatStockThickness || "3/4"} 
                                  onChange={(e) => setGeneratorParams(prev => ({...prev, flatStockThickness: e.target.value}))}
                                  placeholder="3/4"
                                />
                              </div>
                            </div>
                            
                            {generatorParams.ceilingTrimType === "flatstock_panel" && (
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label>Panel Moulding Profile</Label>
                                  <Select 
                                    value={generatorParams.panelMouldingProfile || "1x2"} 
                                    onValueChange={(value) => setGeneratorParams(prev => ({...prev, panelMouldingProfile: value}))}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select profile" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="1x2">1" × 2" Panel Moulding</SelectItem>
                                      <SelectItem value="1x3">1" × 3" Panel Moulding</SelectItem>
                                      <SelectItem value="custom">Custom Profile</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                {generatorParams.panelMouldingProfile === "custom" && (
                                  <div>
                                    <Label>Custom Profile Size</Label>
                                    <Input 
                                      value={generatorParams.customPanelMoulding || "1x2"} 
                                      onChange={(e) => setGeneratorParams(prev => ({...prev, customPanelMoulding: e.target.value}))}
                                      placeholder="e.g., 1.5x2.5"
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Original Panel Trim (kept for compatibility) */}
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="includePanelTrim"
                            checked={generatorParams.includePanelTrim || false}
                            onCheckedChange={(checked) => setGeneratorParams(prev => ({...prev, includePanelTrim: checked}))}
                          />
                          <Label htmlFor="includePanelTrim" className="text-sm">Include basic panel trim around each coffer</Label>
                        </div>
                        
                        {generatorParams.includePanelTrim && (
                          <div className="ml-6 grid grid-cols-2 gap-4">
                            <div>
                              <Label>Trim Width (inches)</Label>
                              <Input 
                                type="number" 
                                step="0.25"
                                value={generatorParams.trimWidth || "1.5"} 
                                onChange={(e) => setGeneratorParams(prev => ({...prev, trimWidth: parseFloat(e.target.value)}))}
                                placeholder="1.5"
                              />
                            </div>
                            <div>
                              <Label>Trim Thickness</Label>
                              <Input 
                                value={generatorParams.trimThickness || "1/2"} 
                                onChange={(e) => setGeneratorParams(prev => ({...prev, trimThickness: e.target.value}))}
                                placeholder="1/2"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Visual Preview */}
                  {generatorParams.roomLength && generatorParams.roomWidth && generatorParams.totalBoxes && (
                    <div className="border rounded-lg p-4 space-y-4">
                      <h4 className="font-medium">Layout Preview</h4>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        {(() => {
                          const roomLength = generatorParams.roomLength;
                          const roomWidth = generatorParams.roomWidth;
                          const totalBoxes = generatorParams.totalBoxes;
                          const beamWidth = generatorParams.beamWidth || 6;
                          
                          // Calculate grid dimensions
                          let boxesPerRow, numberOfRows;
                          
                          if (generatorParams.layoutType === "square") {
                            const sqrtBoxes = Math.sqrt(totalBoxes);
                            boxesPerRow = numberOfRows = Math.ceil(sqrtBoxes);
                          } else if (generatorParams.layoutType === "rectangular") {
                            boxesPerRow = generatorParams.boxesPerRow || Math.ceil(Math.sqrt(totalBoxes));
                            numberOfRows = Math.ceil(totalBoxes / boxesPerRow);
                          } else {
                            boxesPerRow = generatorParams.boxesPerRow || Math.ceil(Math.sqrt(totalBoxes));
                            numberOfRows = generatorParams.numberOfRows || Math.ceil(totalBoxes / boxesPerRow);
                          }

                          // Calculate coffer box dimensions (grid beams go to walls by default)
                          const totalBeamWidthHorizontal = (boxesPerRow - 1) * beamWidth; // Interior beams only
                          const totalBeamWidthVertical = (numberOfRows - 1) * beamWidth;   // Interior beams only
                          const availableWidth = roomWidth - totalBeamWidthHorizontal;
                          const availableHeight = roomLength - totalBeamWidthVertical;
                          const boxWidth = roundToSixteenths(availableWidth / boxesPerRow);
                          const boxHeight = roundToSixteenths(availableHeight / numberOfRows);

                          // Preview scaling for display
                          const maxDisplaySize = 300;
                          const scale = Math.min(maxDisplaySize / roomWidth, maxDisplaySize / roomLength);
                          const displayWidth = roomWidth * scale;
                          const displayHeight = roomLength * scale;
                          const displayBeamWidth = beamWidth * scale;
                          const displayBoxWidth = boxWidth * scale;
                          const displayBoxHeight = boxHeight * scale;

                          return (
                            <div className="space-y-4">
                              <div className="text-sm text-gray-600">
                                <div>Grid: {boxesPerRow} × {numberOfRows} = {boxesPerRow * numberOfRows} boxes</div>
                                <div>Box Size: {formatDimensionDisplay(boxWidth)}" × {formatDimensionDisplay(boxHeight)}"</div>
                                <div>Room: {roomLength}" × {roomWidth}"</div>
                                <div>Beam Profile: {
                                  generatorParams.beamProfile === "mitered" ? "Mitered Joints" :
                                  generatorParams.beamProfile === "recessed_up" || !generatorParams.beamProfile ? "Bottom Recessed Up 1/4\"" :
                                  generatorParams.beamProfile === "recessed_down" ? "Bottom Recessed Down" :
                                  "Bottom Recessed Up 1/4\""
                                }</div>
                                {generatorParams.includePerimeterBeam === true && (
                                  <div>
                                    Perimeter: {generatorParams.perimeterBeamType === "half" ? "Half Width" : 
                                              generatorParams.perimeterBeamType === "custom" ? "Custom" : "Full"} beam 
                                    ({generatorParams.perimeterBeamType === "half" ? 
                                      `${(generatorParams.beamWidth || 6) / 2}" × ${generatorParams.beamDepth || 4}"` : 
                                      generatorParams.perimeterBeamType === "custom" ? 
                                        `${generatorParams.perimeterBeamWidth || generatorParams.beamWidth}" × ${generatorParams.perimeterBeamDepth || generatorParams.beamDepth}"` : 
                                        `${generatorParams.beamWidth || 6}" × ${generatorParams.beamDepth || 4}"`})
                                  </div>
                                )}
                              </div>
                              
                              <div 
                                className="relative border-2 border-gray-800 bg-white mx-auto overflow-visible"
                                style={{
                                  width: `${displayWidth}px`,
                                  height: `${displayHeight}px`,
                                  // Add padding when perimeter beam is included
                                  ...(generatorParams.includePerimeterBeam === true && {
                                    margin: `${(() => {
                                      let perimBeamDisplayWidth = displayBeamWidth;
                                      if (generatorParams.perimeterBeamType === "half") {
                                        perimBeamDisplayWidth = displayBeamWidth / 2;
                                      } else if (generatorParams.perimeterBeamType === "custom") {
                                        const customRatio = (generatorParams.perimeterBeamWidth || generatorParams.beamWidth || 6) / (generatorParams.beamWidth || 6);
                                        perimBeamDisplayWidth = displayBeamWidth * customRatio;
                                      }
                                      return `${perimBeamDisplayWidth + 10}px auto`;
                                    })()}`
                                  })
                                }}
                              >
                                {/* Render coffer boxes (grid goes to walls) */}
                                {Array.from({ length: numberOfRows }, (_, row) =>
                                  Array.from({ length: boxesPerRow }, (_, col) => (
                                    <div
                                      key={`${row}-${col}`}
                                      className="absolute bg-blue-100 border border-blue-300"
                                      style={{
                                        left: `${col * displayBoxWidth + col * displayBeamWidth}px`,
                                        top: `${row * displayBoxHeight + row * displayBeamWidth}px`,
                                        width: `${displayBoxWidth}px`,
                                        height: `${displayBoxHeight}px`
                                      }}
                                    />
                                  ))
                                )}
                                
                                {/* Render cross beams (horizontal - shorter, no seams needed) */}
                                {Array.from({ length: numberOfRows - 1 }, (_, i) => (
                                  <div
                                    key={`cross-beam-${i}`}
                                    className="absolute bg-amber-200 border border-amber-400"
                                    style={{
                                      left: '0px',
                                      top: `${(i + 1) * displayBoxHeight + i * displayBeamWidth}px`,
                                      width: `${displayWidth}px`,
                                      height: `${displayBeamWidth}px`
                                    }}
                                  />
                                ))}
                                
                                {/* Render main beams (vertical - 200" long, need seams) */}
                                {Array.from({ length: boxesPerRow - 1 }, (_, i) => {
                                  // Calculate if this beam needs seaming (over 16')  
                                  const needsSeam = roomLength > 192; // roomLength = 200" main beam length
                                  let seamLocation = null;
                                  
                                  if (needsSeam) {
                                    // Calculate cross beam center positions to match actual cross beam rendering
                                    const horizontalBeamCenters = [];
                                    
                                    for (let j = 0; j < numberOfRows - 1; j++) {
                                      // Cross beam center = cross beam top position + half beam width
                                      const crossBeamTop = (j + 1) * displayBoxHeight + j * displayBeamWidth;
                                      const crossBeamCenter = crossBeamTop + (displayBeamWidth / 2);
                                      horizontalBeamCenters.push(crossBeamCenter);
                                    }
                                    
                                    // Force both systems to use the same cross beam (second one, index 1)
                                    // Since both are equidistant from center, this ensures consistency
                                    const closestIndex = horizontalBeamCenters.length > 1 ? 1 : 0;
                                    seamLocation = horizontalBeamCenters[closestIndex];
                                    console.log('Config preview VERTICAL MAIN beam joint (FORCED INDEX 1):', {
                                      horizontalBeamCenters, seamLocation, closestIndex
                                    });
                                  }
                                  
                                  return (
                                    <div key={`main-beam-${i}`} className="absolute">
                                      {/* Main vertical beam */}
                                      <div
                                        className="absolute bg-green-200 border border-green-400"
                                        style={{
                                          left: `${(i + 1) * displayBoxWidth + i * displayBeamWidth}px`,
                                          top: '0px',
                                          width: `${displayBeamWidth}px`,
                                          height: `${displayHeight}px`
                                        }}
                                      />
                                      {/* Joint line if seamed */}
                                      {needsSeam && seamLocation && (
                                        <div
                                          className="absolute bg-red-500"
                                          style={{
                                            left: `${(i + 1) * displayBoxWidth + i * displayBeamWidth}px`,
                                            top: `${seamLocation}px`,
                                            width: `${displayBeamWidth}px`,
                                            height: '2px',
                                            zIndex: 10
                                          }}
                                          title={`Seam at ${formatDimensionDisplay(roundToSixteenths(seamLocation))}" from wall`}
                                        />
                                      )}
                                    </div>
                                  );
                                })}
                                
                                {/* Render perimeter beam if included */}
                                {generatorParams.includePerimeterBeam === true && (() => {
                                  let perimBeamDisplayWidth = displayBeamWidth;
                                  
                                  if (generatorParams.perimeterBeamType === "half") {
                                    perimBeamDisplayWidth = displayBeamWidth / 2;
                                  } else if (generatorParams.perimeterBeamType === "custom") {
                                    const customRatio = (generatorParams.perimeterBeamWidth || generatorParams.beamWidth || 6) / (generatorParams.beamWidth || 6);
                                    perimBeamDisplayWidth = displayBeamWidth * customRatio;
                                  }
                                  
                                  return (
                                    <>
                                      {/* Top perimeter beam */}
                                      <div
                                        className="absolute bg-red-200 border-2 border-red-400"
                                        style={{
                                          left: `${-perimBeamDisplayWidth}px`,
                                          top: `${-perimBeamDisplayWidth}px`,
                                          width: `${displayWidth + 2 * perimBeamDisplayWidth}px`,
                                          height: `${perimBeamDisplayWidth}px`
                                        }}
                                      />
                                      {/* Bottom perimeter beam */}
                                      <div
                                        className="absolute bg-red-200 border-2 border-red-400"
                                        style={{
                                          left: `${-perimBeamDisplayWidth}px`,
                                          top: `${displayHeight}px`,
                                          width: `${displayWidth + 2 * perimBeamDisplayWidth}px`,
                                          height: `${perimBeamDisplayWidth}px`
                                        }}
                                      />
                                      {/* Left perimeter beam */}
                                      <div
                                        className="absolute bg-red-200 border-2 border-red-400"
                                        style={{
                                          left: `${-perimBeamDisplayWidth}px`,
                                          top: `${-perimBeamDisplayWidth}px`,
                                          width: `${perimBeamDisplayWidth}px`,
                                          height: `${displayHeight + 2 * perimBeamDisplayWidth}px`
                                        }}
                                      />
                                      {/* Right perimeter beam */}
                                      <div
                                        className="absolute bg-red-200 border-2 border-red-400"
                                        style={{
                                          left: `${displayWidth}px`,
                                          top: `${-perimBeamDisplayWidth}px`,
                                          width: `${perimBeamDisplayWidth}px`,
                                          height: `${displayHeight + 2 * perimBeamDisplayWidth}px`
                                        }}
                                      />
                                    </>
                                  );
                                })()}
                              </div>
                              
                              <div className="text-xs text-gray-500 text-center">
                                <div className="flex justify-center gap-4">
                                  <span><span className="inline-block w-3 h-3 bg-blue-100 border border-blue-300 mr-1"></span>Coffer Boxes</span>
                                  <span><span className="inline-block w-3 h-3 bg-amber-200 border border-amber-400 mr-1"></span>Grid Beams</span>
                                  {generatorParams.includePerimeterBeam === true && (
                                    <span><span className="inline-block w-3 h-3 bg-red-200 border-2 border-red-400 mr-1"></span>Perimeter Beam</span>
                                  )}
                                </div>
                              </div>
                              
                              {/* Export Configuration Buttons */}
                              <div className="mt-4 flex justify-center gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => {
                                    // Calculate perimeter beam details if included
                                    let perimeterBeamData = null;
                                    if (generatorParams.includePerimeterBeam === true) {
                                      let perimBeamWidth = generatorParams.beamWidth || 6;
                                      let perimBeamDepth = generatorParams.beamDepth || 4;
                                      
                                      if (generatorParams.perimeterBeamType === "half") {
                                        perimBeamWidth = (generatorParams.beamWidth || 6) / 2;
                                      } else if (generatorParams.perimeterBeamType === "custom") {
                                        perimBeamWidth = generatorParams.perimeterBeamWidth || (generatorParams.beamWidth || 6);
                                        perimBeamDepth = generatorParams.perimeterBeamDepth || (generatorParams.beamDepth || 4);
                                      }
                                      
                                      const perimeterLength = 2 * (roomLength + roomWidth);
                                      const perimeterPieces = Math.ceil(perimeterLength / 96);
                                      
                                      perimeterBeamData = {
                                        type: generatorParams.perimeterBeamType,
                                        width: perimBeamWidth,
                                        depth: perimBeamDepth,
                                        pieces: perimeterPieces,
                                        totalLength: perimeterLength
                                      };
                                    }

                                    // Generate export data
                                    const exportData = {
                                      projectName: `Coffered Ceiling - ${new Date().toLocaleDateString()}`,
                                      roomDimensions: {
                                        length: roomLength,
                                        width: roomWidth,
                                        area: ((roomLength * roomWidth) / 144).toFixed(1) // sq ft
                                      },
                                      layout: {
                                        type: generatorParams.layoutType,
                                        totalBoxes: totalBoxes,
                                        grid: `${boxesPerRow} × ${numberOfRows}`,
                                        boxDimensions: `${formatDimensionDisplay(boxWidth)}" × ${formatDimensionDisplay(boxHeight)}"`
                                      },
                                      beamSpecifications: {
                                        width: generatorParams.beamWidth,
                                        depth: generatorParams.beamDepth,
                                        material: generatorParams.beamMaterial || "Poplar"
                                      },
                                      materialBreakdown: {
                                        mainBeams: {
                                          quantity: numberOfRows + 1,
                                          length: roomLength,
                                          description: `Main Beams (${roomLength}" length)`
                                        },
                                        crossBeams: {
                                          quantity: boxesPerRow + 1,
                                          length: roomWidth,
                                          description: `Cross Beams (${roomWidth}" length)`
                                        },
                                        intersectionBlocks: {
                                          quantity: (boxesPerRow + 1) * (numberOfRows + 1),
                                          dimensions: `${generatorParams.beamWidth}" × ${generatorParams.beamWidth}" × ${generatorParams.beamDepth}"`,
                                          description: "Beam Intersection Blocks"
                                        },
                                        panels: {
                                          quantity: totalBoxes,
                                          dimensions: `${formatDimensionDisplay(boxWidth)}" × ${formatDimensionDisplay(boxHeight)}" × 1/2"`,
                                          material: generatorParams.panelMaterial || "MDF",
                                          description: "Coffer Panels"
                                        },
                                        perimeterBeam: perimeterBeamData
                                      },
                                      timestamp: new Date().toISOString()
                                    };

                                    // Create formatted text export
                                    const exportText = `COFFERED CEILING CONFIGURATION
Generated: ${new Date().toLocaleString()}

ROOM SPECIFICATIONS
Room Dimensions: ${roomLength}" × ${roomWidth}" (${exportData.roomDimensions.area} sq ft)
Layout: ${exportData.layout.grid} grid (${totalBoxes} total boxes)
Individual Box Size: ${formatDimensionDisplay(boxWidth)}" × ${formatDimensionDisplay(boxHeight)}"

BEAM SPECIFICATIONS  
Material: ${exportData.beamSpecifications.material}
Beam Size: ${exportData.beamSpecifications.width}" × ${exportData.beamSpecifications.depth}"

MATERIAL BREAKDOWN
Main Beams: ${exportData.materialBreakdown.mainBeams.quantity} pcs @ ${exportData.materialBreakdown.mainBeams.length}"
Cross Beams: ${exportData.materialBreakdown.crossBeams.quantity} pcs @ ${exportData.materialBreakdown.crossBeams.length}"
Intersection Blocks: ${exportData.materialBreakdown.intersectionBlocks.quantity} pcs @ ${exportData.materialBreakdown.intersectionBlocks.dimensions}
Coffer Panels: ${exportData.materialBreakdown.panels.quantity} pcs @ ${exportData.materialBreakdown.panels.dimensions} (${exportData.materialBreakdown.panels.material})${perimeterBeamData ? `
Perimeter Beam: ${perimeterBeamData.pieces} pcs @ 96" (${perimeterBeamData.type} beam, ${perimeterBeamData.width}" × ${perimeterBeamData.depth}")
Perimeter Corner Blocks: 4 pcs @ ${perimeterBeamData.width}" × ${perimeterBeamData.width}" × ${perimeterBeamData.depth}"` : ''}${generatorParams.includeFasciaTrim ? `

TRIM DETAILS` : ''}${generatorParams.includeFasciaTrim ? `
Fascia Trim: ${Math.ceil(((numberOfRows + 1) * roomLength + (boxesPerRow + 1) * roomWidth) * 2 / 96)} pcs @ 96" (${generatorParams.fasciaHeight || 4}" × ${generatorParams.fasciaThickness || "3/4"})` : ''}${generatorParams.includeCrownMoulding ? `
Crown Moulding: ${Math.ceil((2 * (boxWidth + boxHeight) * totalBoxes) / 96)} pcs @ 96" (${generatorParams.crownWallCoverage || 3.25}" wall × ${generatorParams.crownCeilingCoverage || 3.25}" ceiling)` : ''}${generatorParams.includeCeilingTrim ? `
Ceiling Flat Stock: ${Math.ceil((2 * (roomLength + roomWidth)) / 96)} pcs @ 96" (${generatorParams.flatStockWidth || 3}" × ${generatorParams.flatStockThickness || "3/4"})` : ''}${generatorParams.includeCeilingTrim && generatorParams.ceilingTrimType === "flatstock_panel" ? `
Panel Moulding: ${Math.ceil((2 * (roomLength + roomWidth)) / 96)} pcs @ 96" (${generatorParams.panelMouldingProfile === "custom" ? generatorParams.customPanelMoulding : generatorParams.panelMouldingProfile || "1x2"})` : ''}${generatorParams.includePanelTrim ? `
Basic Panel Trim: ${Math.ceil((2 * (boxWidth + boxHeight) * totalBoxes) / 96)} pcs @ 96" (${generatorParams.trimWidth || 1.5}" × ${generatorParams.trimThickness || "1/2"})` : ''}

NOTES
- All dimensions in inches unless noted
- Beam spacing calculated automatically based on room size
- Material quantities do not include waste allowance
- Consider local building codes for structural requirements`;

                                    // Create and download file
                                    const blob = new Blob([exportText], { type: 'text/plain' });
                                    const url = URL.createObjectURL(blob);
                                    const link = document.createElement('a');
                                    link.href = url;
                                    link.download = `coffered-ceiling-config-${new Date().toISOString().split('T')[0]}.txt`;
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                    URL.revokeObjectURL(url);

                                    toast({
                                      title: "Configuration Exported",
                                      description: "Coffered ceiling configuration downloaded as text file",
                                    });
                                  }}
                                >
                                  <Download size={14} className="mr-1" />
                                  Export TXT
                                </Button>
                                
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => {
                                    // Generate CSV export for material list
                                    const csvData = [
                                      ['Item', 'Quantity', 'Length (in)', 'Width (in)', 'Thickness (in)', 'Material', 'Notes']
                                    ];

                                    // Main beams (interior only - beams go to walls)
                                    if (numberOfRows > 1) {
                                      csvData.push([
                                        `Main Beams (Interior)`,
                                        numberOfRows - 1,
                                        roomLength,
                                        generatorParams.beamWidth,
                                        generatorParams.beamDepth,
                                        generatorParams.beamMaterial || 'Pine',
                                        `${roomLength}" interior beams`
                                      ]);
                                    }

                                    // Cross beams (interior only - beams go to walls)
                                    if (boxesPerRow > 1) {
                                      csvData.push([
                                        `Cross Beams (Interior)`,
                                        boxesPerRow - 1,
                                        roomWidth,
                                        generatorParams.beamWidth,
                                        generatorParams.beamDepth,
                                        generatorParams.beamMaterial || 'Pine',
                                        `${roomWidth}" interior beams`
                                      ]);
                                    }

                                    // Intersection blocks (interior crossings only)
                                    const interiorIntersections = (boxesPerRow - 1) * (numberOfRows - 1);
                                    if (interiorIntersections > 0) {
                                      csvData.push([
                                        `Intersection Blocks`,
                                        interiorIntersections,
                                        generatorParams.beamWidth,
                                        generatorParams.beamWidth,
                                        generatorParams.beamDepth,
                                        generatorParams.beamMaterial || 'Pine',
                                        'Interior beam intersection blocks'
                                      ]);
                                    }

                                    // Coffer panels
                                    csvData.push([
                                      `Coffer Panels`,
                                      totalBoxes,
                                      boxHeight.toFixed(1),
                                      boxWidth.toFixed(1),
                                      '0.5',
                                      generatorParams.panelMaterial || 'MDF',
                                      `${boxWidth.toFixed(1)}" × ${boxHeight.toFixed(1)}" panels`
                                    ]);

                                    // Add perimeter beam if included
                                    if (generatorParams.includePerimeterBeam === true) {
                                      let perimBeamWidth = generatorParams.beamWidth || 6;
                                      let perimBeamDepth = generatorParams.beamDepth || 4;
                                      
                                      if (generatorParams.perimeterBeamType === "half") {
                                        perimBeamWidth = (generatorParams.beamWidth || 6) / 2;
                                      } else if (generatorParams.perimeterBeamType === "custom") {
                                        perimBeamWidth = generatorParams.perimeterBeamWidth || (generatorParams.beamWidth || 6);
                                        perimBeamDepth = generatorParams.perimeterBeamDepth || (generatorParams.beamDepth || 4);
                                      }
                                      
                                      const perimeterLength = 2 * (roomLength + roomWidth);
                                      const perimeterPieces = Math.ceil(perimeterLength / 96);
                                      
                                      csvData.push([
                                        `Perimeter Beam (${generatorParams.perimeterBeamType})`,
                                        perimeterPieces,
                                        '96',
                                        perimBeamWidth,
                                        perimBeamDepth,
                                        generatorParams.beamMaterial || 'Pine',
                                        `${perimeterLength}" total perimeter, ${generatorParams.perimeterBeamType} beam`
                                      ]);
                                      
                                      csvData.push([
                                        'Perimeter Corner Blocks',
                                        4,
                                        perimBeamWidth,
                                        perimBeamWidth,
                                        perimBeamDepth,
                                        generatorParams.beamMaterial || 'Pine',
                                        'Corner connection blocks for perimeter'
                                      ]);
                                    }

                                    // Add fascia trim if included
                                    if (generatorParams.includeFasciaTrim === true) {
                                      const mainBeamLength = (numberOfRows - 1) * roomLength;  // Interior beams only
                                      const crossBeamLength = (boxesPerRow - 1) * roomWidth;   // Interior beams only
                                      const totalBeamLength = mainBeamLength + crossBeamLength;
                                      const totalFasciaLength = totalBeamLength * 2;
                                      const fasciaPieces = Math.ceil(totalFasciaLength / 96);
                                      
                                      csvData.push([
                                        'Fascia Trim (beam sides)',
                                        fasciaPieces,
                                        '96',
                                        generatorParams.fasciaHeight || '4',
                                        generatorParams.fasciaThickness || '3/4',
                                        generatorParams.beamMaterial || 'Pine',
                                        `${totalFasciaLength}" total, 2 sides per beam`
                                      ]);
                                    }

                                    // Add crown moulding if included
                                    if (generatorParams.includeCrownMoulding === true) {
                                      const wallCoverage = generatorParams.crownWallCoverage || 3.25;
                                      const ceilingCoverage = generatorParams.crownCeilingCoverage || 3.25;
                                      const perimeterPerBox = 2 * (boxWidth + boxHeight);
                                      const totalCrownLength = perimeterPerBox * totalBoxes;
                                      const crownPieces = Math.ceil(totalCrownLength / 96);
                                      
                                      csvData.push([
                                        `Crown Moulding (${wallCoverage}" wall × ${ceilingCoverage}" ceiling)`,
                                        crownPieces,
                                        '96',
                                        wallCoverage,
                                        ceilingCoverage,
                                        generatorParams.beamMaterial || 'Pine',
                                        `${totalCrownLength.toFixed(1)}" total inside coffer boxes`
                                      ]);
                                    }

                                    // Add ceiling trim if included
                                    if (generatorParams.includeCeilingTrim === true) {
                                      const roomPerimeter = 2 * (roomLength + roomWidth);
                                      const flatStockPieces = Math.ceil(roomPerimeter / 96);
                                      
                                      csvData.push([
                                        'Ceiling Flat Stock',
                                        flatStockPieces,
                                        '96',
                                        generatorParams.flatStockWidth || '3',
                                        generatorParams.flatStockThickness || '3/4',
                                        generatorParams.beamMaterial || 'Pine',
                                        `${roomPerimeter}" room perimeter`
                                      ]);

                                      if (generatorParams.ceilingTrimType === "flatstock_panel") {
                                        const panelMouldingSize = generatorParams.panelMouldingProfile === "custom" ? 
                                          generatorParams.customPanelMoulding : 
                                          generatorParams.panelMouldingProfile || "1x2";
                                        const panelMouldingPieces = Math.ceil(roomPerimeter / 96);
                                        
                                        csvData.push([
                                          `Panel Moulding (${panelMouldingSize})`,
                                          panelMouldingPieces,
                                          '96',
                                          panelMouldingSize.includes("x") ? panelMouldingSize.split("x")[0] : "1",
                                          panelMouldingSize.includes("x") ? panelMouldingSize.split("x")[1] : "2",
                                          generatorParams.beamMaterial || 'Pine',
                                          `${roomPerimeter}" room perimeter, over flat stock`
                                        ]);
                                      }
                                    }

                                    // Add basic panel trim if included
                                    if (generatorParams.includePanelTrim === true) {
                                      const perimeterPerPanel = 2 * (boxWidth + boxHeight);
                                      const totalTrimLength = perimeterPerPanel * totalBoxes;
                                      const trimPieces = Math.ceil(totalTrimLength / 96);
                                      
                                      csvData.push([
                                        'Basic Panel Trim',
                                        trimPieces,
                                        '96',
                                        generatorParams.trimWidth || '1.5',
                                        generatorParams.trimThickness || '1/2',
                                        generatorParams.beamMaterial || 'Pine',
                                        `${totalTrimLength.toFixed(1)}" total around coffer boxes`
                                      ]);
                                    }

                                    // Convert to CSV format
                                    const csvContent = csvData.map(row => 
                                      row.map(cell => `"${cell}"`).join(',')
                                    ).join('\n');

                                    // Add header with project info
                                    const fullCsvContent = `"Coffered Ceiling Material List - Generated ${new Date().toLocaleString()}"\n"Room: ${roomLength}" × ${roomWidth}" (${((roomLength * roomWidth) / 144).toFixed(1)} sq ft)"\n"Layout: ${boxesPerRow} × ${numberOfRows} grid"\n\n${csvContent}`;

                                    // Create and download CSV file
                                    const blob = new Blob([fullCsvContent], { type: 'text/csv' });
                                    const url = URL.createObjectURL(blob);
                                    const link = document.createElement('a');
                                    link.href = url;
                                    link.download = `coffered-ceiling-materials-${new Date().toISOString().split('T')[0]}.csv`;
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                    URL.revokeObjectURL(url);

                                    toast({
                                      title: "Material List Exported",
                                      description: "CSV file ready for spreadsheet import",
                                    });
                                  }}
                                >
                                  <FileText size={14} className="mr-1" />
                                  Export CSV
                                </Button>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {selectedGenerator === "baseboard" && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold">Baseboard Trim Configuration</h3>
                  
                  {/* Project Details */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <Label>Material</Label>
                      <Input 
                        value={generatorParams.material || "Poplar"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, material: e.target.value}))}
                      />
                    </div>
                    <div>
                      <Label>Profile Height (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.profileHeight || 5.5} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, profileHeight: parseFloat(e.target.value) || 5.5}))}
                      />
                    </div>
                    <div>
                      <Label>Material Thickness</Label>
                      <Input 
                        value={generatorParams.thickness || "3/4"} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, thickness: e.target.value}))}
                      />
                    </div>
                    <div>
                      <Label>Base Type</Label>
                      <Select 
                        value={generatorParams.baseType || "1_piece"}
                        onValueChange={(value) => setGeneratorParams(prev => ({...prev, baseType: value}))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1_piece">1-Piece Base</SelectItem>
                          <SelectItem value="2_piece">2-Piece Base (with cap)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Additional Options */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="flex items-center space-x-2">
                        <Checkbox 
                          checked={generatorParams.includeShoe || false}
                          onCheckedChange={(checked) => setGeneratorParams(prev => ({...prev, includeShoe: checked}))}
                        />
                        <span>Include Shoe Moulding</span>
                      </Label>
                    </div>
                    {generatorParams.baseType === "2_piece" && (
                      <div>
                        <Label>Cap Height (inches)</Label>
                        <Input 
                          type="number" 
                          value={generatorParams.capHeight || 1.5} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, capHeight: parseFloat(e.target.value) || 1.5}))}
                        />
                      </div>
                    )}
                  </div>

                  {/* Rooms Configuration */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-md font-semibold">Room Configuration</h4>
                      <Button 
                        type="button"
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          const rooms = generatorParams.baseboardRooms || [];
                          // Auto-generate 5 pieces per room
                          const defaultPieces = Array.from({length: 5}, (_, i) => ({
                            id: `${Date.now()}-${i}`,
                            length: '',
                            leftEnd: 'miter',
                            rightEnd: 'miter',
                            notes: ''
                          }));
                          
                          setGeneratorParams(prev => ({
                            ...prev, 
                            baseboardRooms: [...rooms, {
                              id: Date.now().toString(),
                              name: `Room ${rooms.length + 1}`,
                              pieces: defaultPieces
                            }]
                          }));
                        }}
                      >
                        <Plus size={16} className="mr-2" />
                        Add Room
                      </Button>
                    </div>

                    {(generatorParams.baseboardRooms || []).map((room: any, roomIndex: number) => (
                      <Card key={room.id} className="p-4">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <Label>Room Name</Label>
                              <Input 
                                value={room.name}
                                onChange={(e) => {
                                  const updatedRooms = [...(generatorParams.baseboardRooms || [])];
                                  updatedRooms[roomIndex] = {...room, name: e.target.value};
                                  setGeneratorParams(prev => ({...prev, baseboardRooms: updatedRooms}));
                                }}
                              />
                            </div>
                            <Button 
                              type="button"
                              variant="ghost" 
                              size="sm"
                              className="ml-4 text-red-600"
                              onClick={() => {
                                const updatedRooms = generatorParams.baseboardRooms?.filter((r: any) => r.id !== room.id) || [];
                                setGeneratorParams(prev => ({...prev, baseboardRooms: updatedRooms}));
                              }}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>

                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <Label className="text-sm font-medium">Pieces</Label>
                              <Button 
                                type="button"
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  const updatedRooms = [...(generatorParams.baseboardRooms || [])];
                                  const pieces = room.pieces || [];
                                  updatedRooms[roomIndex] = {
                                    ...room, 
                                    pieces: [...pieces, {
                                      id: `${Date.now()}-${Date.now()}`,
                                      length: '',
                                      leftEnd: 'miter',
                                      rightEnd: 'miter',
                                      notes: ''
                                    }]
                                  };
                                  setGeneratorParams(prev => ({...prev, baseboardRooms: updatedRooms}));
                                }}
                              >
                                <Plus size={14} className="mr-1" />
                                Add Piece
                              </Button>
                            </div>

                            {(room.pieces || []).map((piece: any, pieceIndex: number) => (
                              <div key={piece.id} className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-3 rounded">
                                <div className="col-span-2">
                                  <Label className="text-xs">Length</Label>
                                  <Input 
                                    placeholder="e.g., 8' 6&quot;"
                                    value={piece.length}
                                    onChange={(e) => {
                                      const updatedRooms = [...(generatorParams.baseboardRooms || [])];
                                      const updatedPieces = [...(room.pieces || [])];
                                      updatedPieces[pieceIndex] = {...piece, length: e.target.value};
                                      updatedRooms[roomIndex] = {...room, pieces: updatedPieces};
                                      setGeneratorParams(prev => ({...prev, baseboardRooms: updatedRooms}));
                                    }}
                                  />
                                </div>
                                <div className="col-span-2">
                                  <Label className="text-xs">Left End</Label>
                                  <Select 
                                    value={piece.leftEnd}
                                    onValueChange={(value) => {
                                      const updatedRooms = [...(generatorParams.baseboardRooms || [])];
                                      const updatedPieces = [...(room.pieces || [])];
                                      updatedPieces[pieceIndex] = {...piece, leftEnd: value};
                                      updatedRooms[roomIndex] = {...room, pieces: updatedPieces};
                                      setGeneratorParams(prev => ({...prev, baseboardRooms: updatedRooms}));
                                    }}
                                  >
                                    <SelectTrigger className="h-8">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="miter">Miter</SelectItem>
                                      <SelectItem value="cope">Cope</SelectItem>
                                      <SelectItem value="square">Square</SelectItem>
                                      <SelectItem value="scribe">Scribe</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="col-span-2">
                                  <Label className="text-xs">Right End</Label>
                                  <Select 
                                    value={piece.rightEnd}
                                    onValueChange={(value) => {
                                      const updatedRooms = [...(generatorParams.baseboardRooms || [])];
                                      const updatedPieces = [...(room.pieces || [])];
                                      updatedPieces[pieceIndex] = {...piece, rightEnd: value};
                                      updatedRooms[roomIndex] = {...room, pieces: updatedPieces};
                                      setGeneratorParams(prev => ({...prev, baseboardRooms: updatedRooms}));
                                    }}
                                  >
                                    <SelectTrigger className="h-8">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="miter">Miter</SelectItem>
                                      <SelectItem value="cope">Cope</SelectItem>
                                      <SelectItem value="square">Square</SelectItem>
                                      <SelectItem value="scribe">Scribe</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="col-span-3">
                                  <Label className="text-xs">Notes</Label>
                                  <Input 
                                    placeholder="Optional notes..."
                                    value={piece.notes || ''}
                                    onChange={(e) => {
                                      const updatedRooms = [...(generatorParams.baseboardRooms || [])];
                                      const updatedPieces = [...(room.pieces || [])];
                                      updatedPieces[pieceIndex] = {...piece, notes: e.target.value};
                                      updatedRooms[roomIndex] = {...room, pieces: updatedPieces};
                                      setGeneratorParams(prev => ({...prev, baseboardRooms: updatedRooms}));
                                    }}
                                  />
                                </div>
                                <div className="col-span-1 text-center">
                                  <Button 
                                    type="button"
                                    variant="ghost" 
                                    size="sm"
                                    className="text-red-600 h-8 w-8 p-0"
                                    onClick={() => {
                                      const updatedRooms = [...(generatorParams.baseboardRooms || [])];
                                      const updatedPieces = room.pieces?.filter((p: any) => p.id !== piece.id) || [];
                                      updatedRooms[roomIndex] = {...room, pieces: updatedPieces};
                                      setGeneratorParams(prev => ({...prev, baseboardRooms: updatedRooms}));
                                    }}
                                  >
                                    <Trash2 size={12} />
                                  </Button>
                                </div>
                              </div>
                            ))}

                            {(!room.pieces || room.pieces.length === 0) && (
                              <div className="text-center py-4 text-gray-500 text-sm">
                                No pieces added yet. Click "Add Piece" to start.
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}

                    {(!generatorParams.baseboardRooms || generatorParams.baseboardRooms.length === 0) && (
                      <div className="text-center py-8 text-gray-500">
                        No rooms configured yet. Click "Add Room" to start.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedGenerator === "wall_paneling" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Wall Paneling Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Wall Height (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.wallHeight || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, wallHeight: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Wall Width (inches) *</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.wallWidth || ""} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, wallWidth: parseFloat(e.target.value) || 0}))}
                      />
                    </div>
                    <div>
                      <Label>Panel Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.panelWidth || 12} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, panelWidth: parseFloat(e.target.value) || 12}))}
                      />
                    </div>
                    <div>
                      <Label>Panel Height (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.panelHeight || 24} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, panelHeight: parseFloat(e.target.value) || 24}))}
                      />
                    </div>
                    <div>
                      <Label>Stile Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.stileWidth || 2} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, stileWidth: parseFloat(e.target.value) || 2}))}
                      />
                    </div>
                    <div>
                      <Label>Rail Width (inches)</Label>
                      <Input 
                        type="number" 
                        value={generatorParams.railWidth || 2} 
                        onChange={(e) => setGeneratorParams(prev => ({...prev, railWidth: parseFloat(e.target.value) || 2}))}
                      />
                    </div>
                  </div>
                </div>
              )}



              {selectedGenerator === "window_trim" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Window Trim Configuration</h3>
                  <p className="text-sm text-gray-600">Window trim, cased openings and aprons</p>
                  
                  {/* Multiple Windows Section */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Window Configurations</h4>
                      <Button 
                        type="button"
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          const windows = generatorParams.windows || [];
                          setGeneratorParams(prev => ({
                            ...prev, 
                            windows: [...windows, {
                              id: Date.now(),
                              label: `Window ${windows.length + 1}`,
                              quantity: 1,
                              windowWidth: 36,
                              windowHeight: 48,
                              windowWidthInput: "36",
                              windowHeightInput: "48",
                              jambWidth: 4.5,
                              jambWidthInput: "4 1/2"
                            }]
                          }));
                        }}
                      >
                        <Plus size={14} className="mr-1" />
                        Add Window
                      </Button>
                    </div>
                    
                    {/* Show message if no windows */}
                    {(!generatorParams.windows || generatorParams.windows.length === 0) && (
                      <div className="text-center py-8 text-gray-500">
                        <Button 
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setGeneratorParams(prev => ({
                              ...prev, 
                              windows: [{
                                id: Date.now(),
                                label: "Window 1",
                                quantity: 1,
                                windowWidth: 36,
                                windowHeight: 48,
                                windowWidthInput: "36",
                                windowHeightInput: "48",
                                jambWidth: 4.5,
                                jambWidthInput: "4 1/2"
                              }]
                            }));
                          }}
                        >
                          <Plus size={14} className="mr-1" />
                          Add First Window
                        </Button>
                      </div>
                    )}
                    
                    {/* Window List */}
                    <div className="space-y-4">
                      {(generatorParams.windows || []).map((window: any, index: number) => (
                        <div key={window.id} className="border rounded p-3 space-y-3 bg-gray-50">
                          <div className="flex items-center justify-between">
                            <h5 className="font-medium text-sm">Window {index + 1}</h5>
                            <Button 
                              type="button"
                              variant="ghost" 
                              size="sm"
                              onClick={() => {
                                const windows = generatorParams.windows || [];
                                setGeneratorParams(prev => ({
                                  ...prev, 
                                  windows: windows.filter((w: any) => w.id !== window.id)
                                }));
                              }}
                            >
                              <X size={14} />
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div>
                              <Label className="text-sm">Window Label</Label>
                              <Input 
                                value={window.label || ""} 
                                onChange={(e) => {
                                  const windows = generatorParams.windows || [];
                                  setGeneratorParams(prev => ({
                                    ...prev, 
                                    windows: windows.map((w: any) => w.id === window.id ? {...w, label: e.target.value} : w)
                                  }));
                                }}
                                placeholder="e.g., Living Room Window"
                                className="text-sm"
                              />
                            </div>
                            <div>
                              <Label className="text-sm">Quantity</Label>
                              <Input 
                                type="number" 
                                min="1"
                                value={window.quantity || 1} 
                                onChange={(e) => {
                                  const windows = generatorParams.windows || [];
                                  setGeneratorParams(prev => ({
                                    ...prev, 
                                    windows: windows.map((w: any) => w.id === window.id ? {...w, quantity: parseInt(e.target.value) || 1} : w)
                                  }));
                                }}
                                placeholder="1"
                                className="text-sm"
                              />
                            </div>
                            <div>
                              <Label className="text-sm">Window Jamb Width (inches)</Label>
                              <Input 
                                value={window.windowWidthInput || ""} 
                                onChange={(e) => {
                                  const parsed = parseFractionalInput(e.target.value);
                                  const windows = generatorParams.windows || [];
                                  setGeneratorParams(prev => ({
                                    ...prev, 
                                    windows: windows.map((w: any) => w.id === window.id ? {
                                      ...w, 
                                      windowWidthInput: e.target.value,
                                      windowWidth: parsed
                                    } : w)
                                  }));
                                }}
                                placeholder="e.g., 3 0, 4 6"
                                className="text-sm"
                              />
                            </div>
                            <div>
                              <Label className="text-sm">Window Jamb Height (inches)</Label>
                              <Input 
                                value={window.windowHeightInput || ""} 
                                onChange={(e) => {
                                  const parsed = parseFractionalInput(e.target.value);
                                  const windows = generatorParams.windows || [];
                                  setGeneratorParams(prev => ({
                                    ...prev, 
                                    windows: windows.map((w: any) => w.id === window.id ? {
                                      ...w, 
                                      windowHeightInput: e.target.value,
                                      windowHeight: parsed
                                    } : w)
                                  }));
                                }}
                                placeholder="e.g., 4 0, 5 6"
                                className="text-sm"
                              />
                            </div>
                            <div>
                              <Label className="text-sm">Jamb Width (inches)</Label>
                              <Input 
                                value={window.jambWidthInput || ""} 
                                onChange={(e) => {
                                  const parsed = parseFractionalInput(e.target.value);
                                  const windows = generatorParams.windows || [];
                                  setGeneratorParams(prev => ({
                                    ...prev, 
                                    windows: windows.map((w: any) => w.id === window.id ? {
                                      ...w, 
                                      jambWidthInput: e.target.value,
                                      jambWidth: parsed
                                    } : w)
                                  }));
                                }}
                                placeholder="e.g., 4 1/2, 5 1/4"
                                className="text-sm"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Shared Settings */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Shared Settings (Applied to All Windows)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label>Casing Width (inches) * <span className="text-xs text-gray-500">(accepts fractions: 3 1/2, 2 1/4, etc.)</span></Label>
                      <Input 
                        value={generatorParams.casingWidthInput || formatDimensionDisplay(generatorParams.casingWidth || 3.5)} 
                        onChange={(e) => {
                          const parsed = parseFractionalInput(e.target.value);
                          setGeneratorParams(prev => ({
                            ...prev, 
                            casingWidthInput: e.target.value,
                            casingWidth: parsed
                          }));
                        }}
                        placeholder="e.g., 3 1/2, 2 1/4"
                      />
                    </div>
                    <div>
                      <Label>Casing Type <span className="text-xs text-gray-500">(optional)</span></Label>
                      <Input 
                        type="text" 
                        value={generatorParams.casingType || ""} 
                        onChange={(e) => {
                          setGeneratorParams(prev => ({
                            ...prev, 
                            casingType: e.target.value
                          }));
                        }}
                        placeholder="e.g., Colonial, Ranch, Contemporary"
                      />
                    </div>
                    <div>
                      <Label>Window Reveal (inches) * <span className="text-xs text-gray-500">(accepts fractions: 5/16, 1/4, etc.)</span></Label>
                      <Input 
                        value={generatorParams.windowRevealInput || formatDimensionDisplay(generatorParams.windowReveal || 0.3125)} 
                        onChange={(e) => {
                          const parsed = parseFractionalInput(e.target.value);
                          setGeneratorParams(prev => ({
                            ...prev, 
                            windowRevealInput: e.target.value,
                            windowReveal: parsed
                          }));
                        }}
                        placeholder="e.g., 5/16, 1/4"
                      />
                    </div>
                    </div>
                  </div>

                  {/* Casing Details */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Casing Details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Casing Joint Type</Label>
                        <Select value={generatorParams.casingJointType || "mitered"} onValueChange={(value) => setGeneratorParams(prev => ({...prev, casingJointType: value}))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select joint type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="mitered">Mitered</SelectItem>
                            <SelectItem value="square">Square Cut</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {/* Square Cut Head Reveal Option */}
                      {generatorParams.casingJointType === "square" && (
                        <div>
                          <Label>Head Reveal <span className="text-xs text-gray-500">(optional - extends head past legs)</span></Label>
                          <Input 
                            value={generatorParams.squareHeadRevealInput || ""} 
                            onChange={(e) => {
                              const parsed = parseFractionalInput(e.target.value);
                              setGeneratorParams(prev => ({
                                ...prev, 
                                squareHeadRevealInput: e.target.value,
                                squareHeadReveal: parsed
                              }));
                            }}
                            placeholder="e.g., 1/8, 1/4, 1/2"
                          />
                        </div>
                      )}
                      
                      <div>
                        <Label>Joint Fastening</Label>
                        <Select value={generatorParams.jointMethod || "pocket_screws"} onValueChange={(value) => setGeneratorParams(prev => ({...prev, jointMethod: value}))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select joint method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pocket_screws">Pocket Screws</SelectItem>
                            <SelectItem value="biscuits">Biscuit Joints</SelectItem>
                            <SelectItem value="both">Pocket Screws + Biscuits</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Jamb Configuration */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Jamb Configuration</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Jamb Thickness</Label>
                        <Input 
                          value={generatorParams.jambThickness || "3/4"} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, jambThickness: e.target.value}))}
                          placeholder="e.g., 3/4, 1"
                        />
                      </div>
                      <div>
                        <Label>Jamb Material</Label>
                        <Input 
                          value={generatorParams.jambMaterial || ""} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, jambMaterial: e.target.value}))}
                          placeholder="Leave blank to use main material"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="font-medium">Joinery Methods</Label>
                      <div className="flex gap-6 mt-2">
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="dado"
                            checked={generatorParams.jambMethods?.includes('dado') || false}
                            onCheckedChange={(checked) => {
                              const methods = generatorParams.jambMethods || [];
                              setGeneratorParams(prev => ({
                                ...prev, 
                                jambMethods: checked 
                                  ? [...methods, 'dado']
                                  : methods.filter((m: string) => m !== 'dado')
                              }));
                            }}
                          />
                          <Label htmlFor="dado" className="text-sm">Dado</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="tongue"
                            checked={generatorParams.jambMethods?.includes('tongue') || false}
                            onCheckedChange={(checked) => {
                              const methods = generatorParams.jambMethods || [];
                              setGeneratorParams(prev => ({
                                ...prev, 
                                jambMethods: checked 
                                  ? [...methods, 'tongue']
                                  : methods.filter((m: string) => m !== 'tongue')
                              }));
                            }}
                          />
                          <Label htmlFor="tongue" className="text-sm">Tongue</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="pocket-screwed"
                            checked={generatorParams.jambMethods?.includes('pocket-screwed') || false}
                            onCheckedChange={(checked) => {
                              const methods = generatorParams.jambMethods || [];
                              setGeneratorParams(prev => ({
                                ...prev, 
                                jambMethods: checked 
                                  ? [...methods, 'pocket-screwed']
                                  : methods.filter((m: string) => m !== 'pocket-screwed')
                              }));
                            }}
                          />
                          <Label htmlFor="pocket-screwed" className="text-sm">Pocket Screwed</Label>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500">Note: Jamb width is configured individually for each window above</p>
                  </div>

                  {/* Sill Configuration */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Sill Configuration</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <Label>Sill Width (inches)</Label>
                        <Input 
                          value={generatorParams.sillWidthInput || formatDimensionDisplay(generatorParams.sillWidth || 6)} 
                          onChange={(e) => {
                            const parsed = parseFractionalInput(e.target.value);
                            setGeneratorParams(prev => ({
                              ...prev, 
                              sillWidthInput: e.target.value,
                              sillWidth: parsed
                            }));
                          }}
                          placeholder="e.g., 6, 8"
                        />
                      </div>
                      <div>
                        <Label>Sill Thickness</Label>
                        <Input 
                          value={generatorParams.sillThickness || "1 1/8"} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, sillThickness: e.target.value}))}
                          placeholder="e.g., 1 1/8, 1 1/2"
                        />
                      </div>
                      <div>
                        <Label>Sill Overhang (inches)</Label>
                        <Input 
                          value={generatorParams.sillOverhangInput || formatDimensionDisplay(generatorParams.sillOverhang || 1)} 
                          onChange={(e) => {
                            const parsed = parseFractionalInput(e.target.value);
                            setGeneratorParams(prev => ({
                              ...prev, 
                              sillOverhangInput: e.target.value,
                              sillOverhang: parsed
                            }));
                          }}
                          placeholder="e.g., 1, 1 1/2"
                        />
                      </div>
                      <div>
                        <Label>Sill Material</Label>
                        <Input 
                          value={generatorParams.sillMaterial || ""} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, sillMaterial: e.target.value}))}
                          placeholder="Leave blank to use main material"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Material & Thickness */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Casing & Apron Configuration</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <Label>Casing Thickness</Label>
                        <Input 
                          value={generatorParams.casingThickness || "11/16"} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, casingThickness: e.target.value}))}
                        />
                      </div>
                      <div>
                        <Label>Main Material</Label>
                        <Input 
                          value={generatorParams.material || "Poplar"} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, material: e.target.value}))}
                        />
                      </div>
                      <div>
                        <Label>Apron Width (inches)</Label>
                        <Input 
                          value={generatorParams.apronWidthInput || formatDimensionDisplay(generatorParams.apronWidth || 3.5)} 
                          onChange={(e) => {
                            const parsed = parseFractionalInput(e.target.value);
                            setGeneratorParams(prev => ({
                              ...prev, 
                              apronWidthInput: e.target.value,
                              apronWidth: parsed
                            }));
                          }}
                          placeholder="e.g., 3 1/2, 2 1/4"
                        />
                      </div>
                      <div>
                        <Label>Apron Material</Label>
                        <Input 
                          value={generatorParams.apronMaterial || ""} 
                          onChange={(e) => setGeneratorParams(prev => ({...prev, apronMaterial: e.target.value}))}
                          placeholder="Leave blank to use main material"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}



              {selectedGenerator === "closets" && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold">Closet Configuration</h3>
                  
                  <div className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Individual Closet Configurations</h4>
                      <Button 
                        type="button"
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          const closets = generatorParams.closets || [];
                          setGeneratorParams(prev => ({
                            ...prev, 
                            closets: [...closets, {
                              id: Date.now(),
                              label: `Closet ${closets.length + 1}`,
                              width: 30,
                              widthInput: "30",
                              depth: 24,
                              depthInput: "24",
                              type: "linen"
                            }]
                          }));
                        }}
                      >
                        <Plus size={14} className="mr-1" />
                        Add Closet
                      </Button>
                    </div>
                    
                    {/* Show message if no closets */}
                    {(!generatorParams.closets || generatorParams.closets.length === 0) && (
                      <div className="text-center py-8 text-gray-500">
                        <Button 
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setGeneratorParams(prev => ({
                              ...prev, 
                              closets: [{
                                id: Date.now(),
                                label: "Closet 1",
                                width: 30,
                                widthInput: "30",
                                depth: 24,
                                depthInput: "24",
                                type: "linen"
                              }]
                            }));
                          }}
                        >
                          <Plus size={16} className="mr-2" />
                          Add Your First Closet
                        </Button>
                      </div>
                    )}

                    {/* Individual closet configurations */}
                    {(generatorParams.closets || []).map((closet: any, index: number) => (
                      <div key={closet.id} className="border border-gray-200 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <Input 
                              value={closet.label || `Closet ${index + 1}`}
                              onChange={(e) => {
                                const updatedClosets = [...(generatorParams.closets || [])];
                                updatedClosets[index] = { ...updatedClosets[index], label: e.target.value };
                                setGeneratorParams(prev => ({...prev, closets: updatedClosets}));
                              }}
                              className="w-32 text-sm font-medium"
                            />
                          </div>
                          <Button 
                            type="button"
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              const updatedClosets = (generatorParams.closets || []).filter((_: any, i: number) => i !== index);
                              setGeneratorParams(prev => ({...prev, closets: updatedClosets}));
                            }}
                          >
                            <X size={14} />
                          </Button>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <Label>Width (inches) <span className="text-xs text-gray-500">(accepts fractions)</span></Label>
                            <Input 
                              value={closet.widthInput || formatDimensionDisplay(closet.width || 0)} 
                              onChange={(e) => {
                                const parsed = parseFractionalInput(e.target.value);
                                const updatedClosets = [...(generatorParams.closets || [])];
                                updatedClosets[index] = { 
                                  ...updatedClosets[index], 
                                  widthInput: e.target.value,
                                  width: parsed 
                                };
                                setGeneratorParams(prev => ({...prev, closets: updatedClosets}));
                              }}
                              placeholder="e.g., 30, 42, 48 3/4"
                            />
                          </div>
                          <div>
                            <Label>Depth (inches) <span className="text-xs text-gray-500">(accepts fractions)</span></Label>
                            <Input 
                              value={closet.depthInput || formatDimensionDisplay(closet.depth || 0)} 
                              onChange={(e) => {
                                const parsed = parseFractionalInput(e.target.value);
                                const updatedClosets = [...(generatorParams.closets || [])];
                                updatedClosets[index] = { 
                                  ...updatedClosets[index], 
                                  depthInput: e.target.value,
                                  depth: parsed 
                                };
                                setGeneratorParams(prev => ({...prev, closets: updatedClosets}));
                              }}
                              placeholder="e.g., 24, 20 1/2"
                            />
                          </div>
                          <div>
                            <Label>Type</Label>
                            <Select 
                              value={closet.type || "linen"} 
                              onValueChange={(value) => {
                                const updatedClosets = [...(generatorParams.closets || [])];
                                updatedClosets[index] = { ...updatedClosets[index], type: value };
                                setGeneratorParams(prev => ({...prev, closets: updatedClosets}));
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="linen">Linen</SelectItem>
                                <SelectItem value="shelf_and_pole">Shelf & Pole</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t pt-4">
                <div>
                  <Label>Associate with Job</Label>
                  <Select value={generatorParams.jobId || ""} onValueChange={(value) => setGeneratorParams(prev => ({...prev, jobId: value}))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Job (Optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {jobs.map((job) => (
                        <SelectItem key={job.id} value={job.id}>
                          {job.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-start space-x-3">
                <Button 
                  className="bg-primary hover:bg-primary-dark"
                  onClick={async () => {
                    const generator = [
                      {
                        id: "door_trim",
                        name: "Door Trim",
                        generator: (params: any) => {
                          const cutlist: any[] = [];
                          const doors = params.doors || [];
                          const casingWidth = params.casingWidth || 3.5;
                          const doorReveal = params.doorReveal || 0.3125;
                          const casingJointType = params.casingJointType || "mitered";
                          const squareHeadReveal = params.squareHeadReveal || 0;
                          const usePlinthBlocks = params.usePlinthBlocks || false;
                          const plinthHeight = params.plinthHeight || 0;
                          
                          // Joinery method note
                          const jointMethod = params.jointMethod || "pocket_screws";
                          const joineryNote = jointMethod === "pocket_screws" ? "Pocket screw assembly" :
                                            jointMethod === "biscuits" ? "Biscuit joint assembly" :
                                            jointMethod === "both" ? "Pocket screws + biscuit joint assembly" :
                                            "Standard assembly";
                          
                          // Process each door
                          doors.forEach((door: any) => {
                            const jambHeight = door.jambHeight || 0;
                            const jambWidth = door.jambWidth || 0;
                            const doorQuantity = door.quantity || 1;
                            
                            // Side casings (legs): Different formulas for mitered vs square cuts
                            const headJambThickness = 0.75; // Standard 3/4" head jamb thickness
                            let sideCasingLength;
                            let sideCasingNotes;
                            
                            if (casingJointType === "mitered") {
                              // Mitered: jamb height + reveal + casing width (for miter long point) - head jamb thickness
                              const sideCasingShortPoint = jambHeight + doorReveal - headJambThickness;
                              sideCasingLength = sideCasingShortPoint + casingWidth;
                              sideCasingNotes = `Jamb height ${formatDimensionDisplay(jambHeight)}" + reveal ${formatDimensionDisplay(doorReveal)}" - head jamb 3/4" + casing width ${formatDimensionDisplay(casingWidth)}" (miter long point)${usePlinthBlocks ? ` - plinth ${formatDimensionDisplay(plinthHeight)}"` : ''} - ${joineryNote}`;
                            } else {
                              // Square cut: jamb height + reveal - head jamb thickness (no additional casing width)
                              sideCasingLength = jambHeight + doorReveal - headJambThickness;
                              sideCasingNotes = `Jamb height ${formatDimensionDisplay(jambHeight)}" + reveal ${formatDimensionDisplay(doorReveal)}" - head jamb 3/4"${usePlinthBlocks ? ` - plinth ${formatDimensionDisplay(plinthHeight)}"` : ''} - ${joineryNote}`;
                            }
                            
                            const adjustedSideCasingLength = usePlinthBlocks ? 
                              sideCasingLength - plinthHeight : sideCasingLength;

                            // Head casing calculation varies by joint type
                            const headCasingShortPoint = jambWidth + (doorReveal * 2);
                            let headCasingLength, headCasingNotes;
                            
                            if (casingJointType === "mitered") {
                              // Mitered: jamb width + reveal on both sides + casing width on both ends for miter long points
                              headCasingLength = headCasingShortPoint + (casingWidth * 2);
                              headCasingNotes = `Jamb width ${formatDimensionDisplay(jambWidth)}" + reveal ${formatDimensionDisplay(doorReveal * 2)}" + casing width ${formatDimensionDisplay(casingWidth * 2)}" (both miter long points) - ${joineryNote}`;
                            } else {
                              // Square cut: base calculation + optional head reveal extension
                              headCasingLength = headCasingShortPoint + (casingWidth * 2) + (squareHeadReveal * 2);
                              const revealNote = squareHeadReveal > 0 ? ` + head reveal ${formatDimensionDisplay(squareHeadReveal * 2)}"` : "";
                              headCasingNotes = `Jamb width ${formatDimensionDisplay(jambWidth)}" + reveal ${formatDimensionDisplay(doorReveal * 2)}" + casing width ${formatDimensionDisplay(casingWidth * 2)}"${revealNote} (square cut both ends) - ${joineryNote}`;
                            }
                            
                            // Head casing
                            const casingTypeDesc = params.casingType ? ` (${params.casingType})` : "";
                            cutlist.push({
                              description: `${door.label || "Door"} - Head Casing${casingTypeDesc}`,
                              length: formatDimensionDisplay(headCasingLength),
                              width: formatDimensionDisplay(casingWidth),
                              thickness: params.casingThickness || "11/16",
                              quantity: doorQuantity,
                              material: params.material || "Poplar",
                              notes: headCasingNotes,
                            });
                            
                            // Side casings (2 pieces per door * door quantity)
                            cutlist.push({
                              description: `${door.label || "Door"} - Side Casings${casingTypeDesc}`,
                              length: formatDimensionDisplay(adjustedSideCasingLength),
                              width: formatDimensionDisplay(casingWidth),
                              thickness: params.casingThickness || "11/16",
                              quantity: 2 * doorQuantity,
                              material: params.material || "Poplar",
                              notes: sideCasingNotes,
                            });
                            
                            // Optional cap detail
                            if (params.capDetail && params.capDetail !== "none") {
                              const capWidth = params.capWidth || 0.5;
                              const headReveal = params.headReveal || 0.125;
                              const capLength = headCasingLength + (2 * capWidth) - (2 * headReveal);
                              
                              cutlist.push({
                                description: `${door.label || "Door"} - ${params.capDetail} Cap`,
                                length: formatDimensionDisplay(capLength),
                                width: formatDimensionDisplay(capWidth),
                                thickness: params.capThickness || "1/2",
                                quantity: doorQuantity,
                                material: params.capMaterial || params.material || "Poplar",
                                notes: `${params.capDetail} profile, square cut both ends`,
                              });
                            }
                            
                            // Optional plinth blocks (2 per door * door quantity)
                            if (usePlinthBlocks) {
                              cutlist.push({
                                description: `${door.label || "Door"} - Plinth Blocks`,
                                length: formatDimensionDisplay(plinthHeight),
                                width: formatDimensionDisplay(casingWidth),
                                thickness: params.casingThickness || "11/16",
                                quantity: 2 * doorQuantity,
                                material: params.material || "Poplar",
                                notes: "Square cut all edges",
                              });
                            }
                          });
                          
                          // Consolidate identical pieces while preserving door information
                          const consolidatedCutlist: any[] = [];
                          const itemMap = new Map();
                          
                          cutlist.forEach(item => {
                            const key = `${item.length}-${item.width}-${item.thickness}-${item.material}`;
                            const doorName = item.description.split(' - ')[0]; // Extract door name
                            const pieceType = item.description.split(' - ')[1]; // Extract piece type
                            
                            if (itemMap.has(key)) {
                              const existing = itemMap.get(key);
                              existing.quantity += item.quantity;
                              // Add door name to existing doors list if not already included
                              if (!existing.doors.includes(doorName)) {
                                existing.doors.push(doorName);
                              }
                            } else {
                              itemMap.set(key, {
                                ...item,
                                doors: [doorName],
                                pieceType: pieceType
                              });
                            }
                          });
                          
                          // Convert map back to array with door information in descriptions
                          itemMap.forEach(item => {
                            const doorList = item.doors.length > 1 ? 
                              `${item.doors.slice(0, -1).join(', ')} & ${item.doors[item.doors.length - 1]}` : 
                              item.doors[0];
                            
                            consolidatedCutlist.push({
                              ...item,
                              description: `${doorList} - ${item.pieceType}`,
                              doors: undefined, // Remove helper property
                              pieceType: undefined // Remove helper property
                            });
                          });
                          
                          return consolidatedCutlist;
                        }
                      },
                      {
                        id: "crown_moulding",
                        name: "Crown Moulding",
                        generator: (params: any) => {
                          const { roomLength, roomWidth } = params;
                          const perimeter = (2 * roomLength) + (2 * roomWidth);
                          const totalLength = perimeter * 1.1; // 10% waste
                          const piecesNeeded = Math.ceil(totalLength / 8);
                          
                          return [{
                            description: `Crown Molding - ${params.moldingProfile || "4-1/4"}`,
                            length: 96, // 8 feet in inches
                            width: parseFractionalInput(params.moldingProfile || "4.25"),
                            thickness: parseFractionalInput(params.moldingThickness || "0.75"),
                            quantity: piecesNeeded,
                            material: params.material || "Poplar",
                            notes: `Room perimeter: ${perimeter}', Total needed: ${totalLength.toFixed(1)}'`,
                          }];
                        }
                      },
                      {
                        id: "coffered_ceilings",
                        name: "Coffered Ceilings",
                        generator: (params: any) => {
                          const { 
                            roomLength, 
                            roomWidth, 
                            totalBoxes, 
                            layoutType = "square",
                            boxesPerRow,
                            numberOfRows,
                            beamWidth = 6, 
                            beamDepth = 4,
                            beamMaterial = "Poplar",
                            panelMaterial = "MDF",
                            includePerimeterBeam = false,
                            perimeterBeamType = "full",
                            perimeterBeamWidth,
                            perimeterBeamDepth,
                            includeFasciaTrim = false,
                            fasciaHeight = 4,
                            fasciaThickness = "3/4",
                            includeCrownMoulding = false,
                            crownWallCoverage = 3.25,
                            crownCeilingCoverage = 3.25,
                            includeCeilingTrim = false,
                            ceilingTrimType = "flatstock",
                            flatStockWidth = 3,
                            flatStockThickness = "3/4",
                            panelMouldingProfile = "1x2",
                            customPanelMoulding
                          } = params;
                          
                          const cutlist = [];

                          // Calculate grid dimensions
                          let actualBoxesPerRow, actualNumberOfRows;
                          
                          if (layoutType === "square") {
                            const sqrtBoxes = Math.sqrt(totalBoxes);
                            actualBoxesPerRow = actualNumberOfRows = Math.ceil(sqrtBoxes);
                          } else if (layoutType === "rectangular") {
                            actualBoxesPerRow = boxesPerRow || Math.ceil(Math.sqrt(totalBoxes));
                            actualNumberOfRows = Math.ceil(totalBoxes / actualBoxesPerRow);
                          } else {
                            actualBoxesPerRow = boxesPerRow || Math.ceil(Math.sqrt(totalBoxes));
                            actualNumberOfRows = numberOfRows || Math.ceil(totalBoxes / actualBoxesPerRow);
                          }
                          


                          // Calculate coffer box dimensions (beams go to walls)
                          const totalBeamWidthHorizontal = (actualBoxesPerRow - 1) * beamWidth; // Interior beams only
                          const totalBeamWidthVertical = (actualNumberOfRows - 1) * beamWidth;   // Interior beams only
                          const availableWidth = roomWidth - totalBeamWidthHorizontal;
                          const availableHeight = roomLength - totalBeamWidthVertical;
                          const boxWidth = roundToSixteenths(availableWidth / actualBoxesPerRow);
                          const boxHeight = roundToSixteenths(availableHeight / actualNumberOfRows);

                          // Main beams (running length-wise) - interior beams only
                          if (actualNumberOfRows > 1) {
                            const beamProfileType = params.beamProfile || "recessed_up";
                            
                            if (beamProfileType === "mitered") {
                              // Main beam sides (mitered on one end) - optimize for 16' material
                              const beamLength = roomLength;
                              const needsSeam = beamLength > 192;
                              
                              let actualPieceLength, seamLocation;
                              if (needsSeam) {
                                // Calculate cross beam locations using correct formula
                                // Available space for coffer boxes (subtract interior beam widths)
                                const availableSpace = roomLength - ((actualBoxesPerRow - 1) * beamWidth);
                                const boxLength = availableSpace / actualBoxesPerRow; // Equal coffer box length
                                const crossBeamCenters = [];
                                
                                // Calculate center of each cross beam position
                                for (let i = 0; i < actualBoxesPerRow - 1; i++) {
                                  // Cross beam center = first box + (i × (box + beam width)) + half beam width
                                  const crossBeamCenter = boxLength + (i * (boxLength + beamWidth)) + (beamWidth / 2);
                                  crossBeamCenters.push(roundToSixteenths(crossBeamCenter));
                                }
                                
                                // Use the cross beam center closest to the middle of the room for the joint
                                const roomCenter = roomLength / 2;
                                let closestIndex = 0;
                                let closestDistance = Math.abs(crossBeamCenters[0] - roomCenter);
                                for (let i = 1; i < crossBeamCenters.length; i++) {
                                  const distance = Math.abs(crossBeamCenters[i] - roomCenter);
                                  if (distance < closestDistance) {
                                    closestDistance = distance;
                                    closestIndex = i;
                                  }
                                }
                                
                                seamLocation = crossBeamCenters[closestIndex];
                                actualPieceLength = Math.max(seamLocation, beamLength - seamLocation); // Longer of the two pieces
                              } else {
                                actualPieceLength = beamLength;
                                seamLocation = null;
                              }
                              
                              const sidePiecesFromStock = Math.floor(192 / actualPieceLength);
                              const totalSidePieces = (actualNumberOfRows - 1) * 2 * (needsSeam ? 2 : 1); // Double pieces if seamed
                              const sideStockNeeded = Math.ceil(totalSidePieces / sidePiecesFromStock);
                              const sideWaste = (sideStockNeeded * 192) - (totalSidePieces * actualPieceLength);
                              if (needsSeam && seamLocation !== null) {
                                // Add both pieces separately for seamed beams
                                const piece1Length = seamLocation;
                                const piece2Length = beamLength - seamLocation;
                                const piece1Quantity = (actualNumberOfRows - 1) * 2; // 4 pieces for 3x3 grid
                                const piece2Quantity = (actualNumberOfRows - 1) * 2; // 4 pieces for 3x3 grid
                                
                                cutlist.push({
                                  description: `Main Beam Sides (${formatDimensionDisplay(piece1Length)}" length) - Mitered`,
                                  length: formatDimensionDisplay(piece1Length),
                                  width: formatDimensionDisplay(beamWidth),
                                  thickness: formatDimensionDisplay(beamDepth),
                                  quantity: piece1Quantity,
                                  material: beamMaterial,
                                  notes: `Front-to-back sides, longer pieces with seam at cross beam (${formatDimensionDisplay(seamLocation)}" from wall), combines with ${formatDimensionDisplay(piece2Length)}" pieces to make ${formatDimensionDisplay(beamLength)}" total`
                                });
                                
                                cutlist.push({
                                  description: `Main Beam Sides (${formatDimensionDisplay(piece2Length)}" length) - Mitered`,
                                  length: formatDimensionDisplay(piece2Length),
                                  width: formatDimensionDisplay(beamWidth),
                                  thickness: formatDimensionDisplay(beamDepth),
                                  quantity: piece2Quantity,
                                  material: beamMaterial,
                                  notes: `Front-to-back sides, shorter pieces with seam at cross beam (${formatDimensionDisplay(seamLocation)}" from wall), combines with ${formatDimensionDisplay(piece1Length)}" pieces to make ${formatDimensionDisplay(beamLength)}" total`
                                });
                              } else {
                                cutlist.push({
                                  description: `Main Beam Sides (${formatDimensionDisplay(roomLength)}" length) - Mitered`,
                                  length: formatDimensionDisplay(roomLength),
                                  width: formatDimensionDisplay(beamWidth),
                                  thickness: formatDimensionDisplay(beamDepth),
                                  quantity: (actualNumberOfRows - 1) * 2,
                                  material: beamMaterial,
                                  notes: `Front-to-back sides, mitered one end, ${sidePiecesFromStock} per 16' stock, need ${sideStockNeeded} sticks (${formatDimensionDisplay(sideWaste)}" waste)`
                                });
                              }
                              
                              // Main beam bottoms (mitered both ends) - optimize for 16' material
                              const actualBottomLength = needsSeam && seamLocation !== null ? Math.max(seamLocation, beamLength - seamLocation) : beamLength; // Use same seam location
                              const bottomPiecesFromStock = Math.floor(192 / actualBottomLength);
                              const totalBottomPieces = (actualNumberOfRows - 1) * (needsSeam ? 2 : 1); // Double pieces if seamed
                              const bottomStockNeeded = Math.ceil(totalBottomPieces / bottomPiecesFromStock);
                              const bottomWaste = (bottomStockNeeded * 192) - (totalBottomPieces * actualBottomLength);
                              
                              if (needsSeam && seamLocation !== null) {
                                // Add both pieces separately for seamed bottoms
                                const bottomPiece1Length = seamLocation;
                                const bottomPiece2Length = beamLength - seamLocation;
                                const bottomPiece1Quantity = (actualNumberOfRows - 1); // 2 pieces for 3x3 grid
                                const bottomPiece2Quantity = (actualNumberOfRows - 1); // 2 pieces for 3x3 grid
                                
                                cutlist.push({
                                  description: `Main Beam Bottoms (${formatDimensionDisplay(bottomPiece1Length)}" length) - Mitered`,
                                  length: formatDimensionDisplay(bottomPiece1Length),
                                  width: formatDimensionDisplay(beamWidth),
                                  thickness: formatDimensionDisplay(beamDepth),
                                  quantity: bottomPiece1Quantity,
                                  material: beamMaterial,
                                  notes: `Front-to-back bottoms, longer pieces with seam at cross beam (${formatDimensionDisplay(seamLocation)}" from wall), combines with ${formatDimensionDisplay(bottomPiece2Length)}" pieces to make ${formatDimensionDisplay(beamLength)}" total`
                                });
                                
                                cutlist.push({
                                  description: `Main Beam Bottoms (${formatDimensionDisplay(bottomPiece2Length)}" length) - Mitered`,
                                  length: formatDimensionDisplay(bottomPiece2Length),
                                  width: formatDimensionDisplay(beamWidth),
                                  thickness: formatDimensionDisplay(beamDepth),
                                  quantity: bottomPiece2Quantity,
                                  material: beamMaterial,
                                  notes: `Front-to-back bottoms, shorter pieces with seam at cross beam (${formatDimensionDisplay(seamLocation)}" from wall), combines with ${formatDimensionDisplay(bottomPiece1Length)}" pieces to make ${formatDimensionDisplay(beamLength)}" total`
                                });
                              } else {
                                cutlist.push({
                                  description: `Main Beam Bottoms (${formatDimensionDisplay(roomLength)}" length) - Mitered`,
                                  length: formatDimensionDisplay(roomLength),
                                  width: formatDimensionDisplay(beamWidth),
                                  thickness: formatDimensionDisplay(beamDepth),
                                  quantity: actualNumberOfRows - 1,
                                  material: beamMaterial,
                                  notes: `Front-to-back bottoms, mitered both ends, ${bottomPiecesFromStock} per 16' stock, need ${bottomStockNeeded} sticks (${formatDimensionDisplay(bottomWaste)}" waste)`
                                });
                              }
                            } else if (beamProfileType === "recessed_up") {
                              // Side pieces (3/4" thick with 1/4" rabbet) - optimize for 16' stock
                              const beamLength = roomLength;
                              const sidePiecesFromStock = Math.floor(192 / beamLength);
                              const sideStockNeeded = Math.ceil(((actualNumberOfRows - 1) * 2) / sidePiecesFromStock);
                              const sideWaste = (sideStockNeeded * 192) - (((actualNumberOfRows - 1) * 2) * beamLength);
                              
                              cutlist.push({
                                description: `Main Beam Sides (${roomLength}" length)`,
                                length: roomLength,
                                width: beamWidth,
                                thickness: 0.75,
                                quantity: (actualNumberOfRows - 1) * 2,
                                material: beamMaterial,
                                notes: `Front-to-back 3/4" thick sides with 1/4" rabbet for bottom, ${sidePiecesFromStock} per 16' stock, need ${sideStockNeeded} sticks (${sideWaste}" waste)`
                              });
                              
                              // Bottom pieces (rabbeted into sides 1/4" each side) - optimize for 16' stock
                              const exposedBottomWidth = beamWidth - 1.5; // 6" - (3/4" × 2) = 4.5"
                              const bottomPieceWidth = exposedBottomWidth + 0.5; // 4.5" + (1/4" × 2) = 5"
                              const bottomPiecesFromStock = Math.floor(192 / beamLength);
                              const bottomStockNeeded = Math.ceil((actualNumberOfRows - 1) / bottomPiecesFromStock);
                              const bottomWaste = (bottomStockNeeded * 192) - ((actualNumberOfRows - 1) * beamLength);
                              
                              cutlist.push({
                                description: `Main Beam Bottoms (${roomLength}" length)`,
                                length: roomLength,
                                width: bottomPieceWidth,
                                thickness: 0.75,
                                quantity: actualNumberOfRows - 1,
                                material: beamMaterial,
                                notes: `Front-to-back ${bottomPieceWidth}" wide (rabbeted 1/4" into 3/4" sides), ${bottomPiecesFromStock} per 16' stock, need ${bottomStockNeeded} sticks (${bottomWaste}" waste)`
                              });
                            } else if (beamProfileType === "recessed_down") {
                              // Side pieces - optimize for 16' stock
                              const beamLength = roomLength;
                              const sidePiecesFromStock = Math.floor(192 / beamLength);
                              const sideStockNeeded = Math.ceil(((actualNumberOfRows - 1) * 2) / sidePiecesFromStock);
                              const sideWaste = (sideStockNeeded * 192) - (((actualNumberOfRows - 1) * 2) * beamLength);
                              
                              cutlist.push({
                                description: `Main Beam Sides (${roomLength}" length)`,
                                length: roomLength,
                                width: beamWidth,
                                thickness: beamDepth - 0.75,
                                quantity: (actualNumberOfRows - 1) * 2,
                                material: beamMaterial,
                                notes: `Front-to-back side pieces, ${sidePiecesFromStock} per 16' stock, need ${sideStockNeeded} sticks (${sideWaste}" waste)`
                              });
                              
                              // Bottom pieces (extended down) - optimize for 16' stock
                              const bottomPiecesFromStock = Math.floor(192 / beamLength);
                              const bottomStockNeeded = Math.ceil((actualNumberOfRows - 1) / bottomPiecesFromStock);
                              const bottomWaste = (bottomStockNeeded * 192) - ((actualNumberOfRows - 1) * beamLength);
                              
                              cutlist.push({
                                description: `Main Beam Bottoms (${roomLength}" length)`,
                                length: roomLength,
                                width: beamWidth + 0.5,
                                thickness: 0.75,
                                quantity: actualNumberOfRows - 1,
                                material: beamMaterial,
                                notes: `Front-to-back bottom pieces extending down, ${bottomPiecesFromStock} per 16' stock, need ${bottomStockNeeded} sticks (${bottomWaste}" waste)`
                              });
                            }
                          }

                          // Cross beams (running width-wise) - interior beams only
                          if (actualBoxesPerRow > 1) {
                            const beamProfileType = params.beamProfile || "recessed_up";
                            
                            // Calculate cross beam length: room width minus beam widths, divided by sections
                            // Round to nearest 16th for consistent fractional display
                            const crossBeamLength = roundToSixteenths((roomWidth - (2 * beamWidth)) / actualBoxesPerRow);
                            
                            if (beamProfileType === "mitered") {
                              // Cross beam sides (mitered on one end) - optimize for 16' material
                              const crossBeamNeedsSeam = crossBeamLength > 192;
                              const actualCrossPieceLength = crossBeamNeedsSeam ? crossBeamLength / 2 : crossBeamLength;
                              const crossSidePiecesFromStock = Math.floor(192 / actualCrossPieceLength);
                              const totalCrossSidePieces = (actualBoxesPerRow - 1) * 2 * (crossBeamNeedsSeam ? 2 : 1);
                              const crossSideStockNeeded = Math.ceil(totalCrossSidePieces / crossSidePiecesFromStock);
                              const crossSideWaste = (crossSideStockNeeded * 192) - (totalCrossSidePieces * actualCrossPieceLength);
                              
                              // Total cross beam assemblies needed: sections per beam × number of cross beams
                              const totalCrossBeamAssemblies = actualBoxesPerRow * (actualBoxesPerRow - 1);
                              
                              cutlist.push({
                                description: crossBeamNeedsSeam 
                                  ? `Cross Beam Sides (${formatDimensionDisplay(actualCrossPieceLength)}" length, 2 per beam) - Mitered` 
                                  : `Cross Beam Sides (${formatDimensionDisplay(crossBeamLength)}" length) - Mitered`,
                                length: formatDimensionDisplay(actualCrossPieceLength),
                                width: formatDimensionDisplay(beamWidth),
                                thickness: formatDimensionDisplay(beamDepth),
                                quantity: totalCrossBeamAssemblies * 2 * (crossBeamNeedsSeam ? 2 : 1),
                                material: beamMaterial,
                                notes: crossBeamNeedsSeam 
                                  ? `Side-to-side sides with center seam (${formatDimensionDisplay(crossBeamLength)}" total), ${crossSidePiecesFromStock} per 16' stock, need ${crossSideStockNeeded} sticks (${formatDimensionDisplay(crossSideWaste)}" waste)` 
                                  : `Side-to-side sides, mitered one end, ${crossSidePiecesFromStock} per 16' stock, need ${crossSideStockNeeded} sticks (${formatDimensionDisplay(crossSideWaste)}" waste)`
                              });
                              
                              // Cross beam bottoms (mitered both ends) - optimize for 16' material
                              const actualCrossBottomLength = crossBeamNeedsSeam ? crossBeamLength / 2 : crossBeamLength;
                              const crossBottomPiecesFromStock = Math.floor(192 / actualCrossBottomLength);
                              const totalCrossBottomPieces = totalCrossBeamAssemblies * (crossBeamNeedsSeam ? 2 : 1);
                              const crossBottomStockNeeded = Math.ceil(totalCrossBottomPieces / crossBottomPiecesFromStock);
                              const crossBottomWaste = (crossBottomStockNeeded * 192) - (totalCrossBottomPieces * actualCrossBottomLength);
                              
                              cutlist.push({
                                description: crossBeamNeedsSeam 
                                  ? `Cross Beam Bottoms (${formatDimensionDisplay(actualCrossBottomLength)}" length, 2 per beam) - Mitered` 
                                  : `Cross Beam Bottoms (${formatDimensionDisplay(crossBeamLength)}" length) - Mitered`,
                                length: formatDimensionDisplay(actualCrossBottomLength),
                                width: formatDimensionDisplay(beamWidth),
                                thickness: formatDimensionDisplay(beamDepth),
                                quantity: totalCrossBottomPieces,
                                material: beamMaterial,
                                notes: crossBeamNeedsSeam 
                                  ? `Side-to-side bottoms with center seam (${formatDimensionDisplay(crossBeamLength)}" total), ${crossBottomPiecesFromStock} per 16' stock, need ${crossBottomStockNeeded} sticks (${formatDimensionDisplay(crossBottomWaste)}" waste)` 
                                  : `Side-to-side bottoms, mitered both ends, ${crossBottomPiecesFromStock} per 16' stock, need ${crossBottomStockNeeded} sticks (${formatDimensionDisplay(crossBottomWaste)}" waste)`
                              });
                            } else if (beamProfileType === "recessed_up") {
                              // Total cross beam assemblies needed: sections per beam × number of cross beams
                              const totalCrossBeamAssemblies = actualBoxesPerRow * (actualBoxesPerRow - 1);
                              
                              // Side pieces (3/4" thick with 1/4" rabbet) - optimize for 16' stock
                              const beamLength = crossBeamLength;
                              const sidePiecesFromStock = Math.floor(192 / beamLength);
                              const sideStockNeeded = Math.ceil((totalCrossBeamAssemblies * 2) / sidePiecesFromStock);
                              const sideWaste = (sideStockNeeded * 192) - ((totalCrossBeamAssemblies * 2) * beamLength);
                              
                              cutlist.push({
                                description: `Cross Beam Sides (${formatDimensionDisplay(crossBeamLength)}" length)`,
                                length: formatDimensionDisplay(crossBeamLength),
                                width: formatDimensionDisplay(beamWidth),
                                thickness: "3/4",
                                quantity: totalCrossBeamAssemblies * 2,
                                material: beamMaterial,
                                notes: `Side-to-side 3/4" thick sides with 1/4" rabbet for bottom, ${sidePiecesFromStock} per 16' stock, need ${sideStockNeeded} sticks (${formatDimensionDisplay(sideWaste)}" waste)`
                              });
                              
                              // Bottom pieces (rabbeted into sides 1/4" each side) - optimize for 16' stock
                              const exposedBottomWidth = beamWidth - 1.5; // 6" - (3/4" × 2) = 4.5"
                              const bottomPieceWidth = exposedBottomWidth + 0.5; // 4.5" + (1/4" × 2) = 5"
                              const bottomPiecesFromStock = Math.floor(192 / beamLength);
                              const bottomStockNeeded = Math.ceil(totalCrossBeamAssemblies / bottomPiecesFromStock);
                              const bottomWaste = (bottomStockNeeded * 192) - (totalCrossBeamAssemblies * beamLength);
                              
                              cutlist.push({
                                description: `Cross Beam Bottoms (${formatDimensionDisplay(crossBeamLength)}" length)`,
                                length: formatDimensionDisplay(crossBeamLength),
                                width: formatDimensionDisplay(bottomPieceWidth),
                                thickness: "3/4",
                                quantity: totalCrossBeamAssemblies,
                                material: beamMaterial,
                                notes: `Side-to-side ${formatDimensionDisplay(bottomPieceWidth)}" wide (rabbeted 1/4" into 3/4" sides), ${bottomPiecesFromStock} per 16' stock, need ${bottomStockNeeded} sticks (${formatDimensionDisplay(bottomWaste)}" waste)`
                              });
                            } else if (beamProfileType === "recessed_down") {
                              // Total cross beam assemblies needed: sections per beam × number of cross beams
                              const totalCrossBeamAssemblies = actualBoxesPerRow * (actualBoxesPerRow - 1);
                              
                              // Side pieces - optimize for 16' stock
                              const beamLength = crossBeamLength;
                              const sidePiecesFromStock = Math.floor(192 / beamLength);
                              const sideStockNeeded = Math.ceil((totalCrossBeamAssemblies * 2) / sidePiecesFromStock);
                              const sideWaste = (sideStockNeeded * 192) - ((totalCrossBeamAssemblies * 2) * beamLength);
                              
                              cutlist.push({
                                description: `Cross Beam Sides (${formatDimensionDisplay(crossBeamLength)}" length)`,
                                length: formatDimensionDisplay(crossBeamLength),
                                width: formatDimensionDisplay(beamWidth),
                                thickness: formatDimensionDisplay(beamDepth - 0.75),
                                quantity: totalCrossBeamAssemblies * 2,
                                material: beamMaterial,
                                notes: `Side-to-side side pieces, ${sidePiecesFromStock} per 16' stock, need ${sideStockNeeded} sticks (${formatDimensionDisplay(sideWaste)}" waste)`
                              });
                              
                              // Bottom pieces (extended down) - optimize for 16' stock
                              const bottomPiecesFromStock = Math.floor(192 / beamLength);
                              const bottomStockNeeded = Math.ceil(totalCrossBeamAssemblies / bottomPiecesFromStock);
                              const bottomWaste = (bottomStockNeeded * 192) - (totalCrossBeamAssemblies * beamLength);
                              
                              cutlist.push({
                                description: `Cross Beam Bottoms (${formatDimensionDisplay(crossBeamLength)}" length)`,
                                length: formatDimensionDisplay(crossBeamLength),
                                width: formatDimensionDisplay(beamWidth + 0.5),
                                thickness: "3/4",
                                quantity: totalCrossBeamAssemblies,
                                material: beamMaterial,
                                notes: `Side-to-side bottom pieces extending down, ${bottomPiecesFromStock} per 16' stock, need ${bottomStockNeeded} sticks (${formatDimensionDisplay(bottomWaste)}" waste)`
                              });
                            }
                          }



                          // Perimeter beam (optional)
                          if (includePerimeterBeam === true) {
                            let perimBeamWidth = beamWidth;
                            let perimBeamDepth = beamDepth;
                            
                            if (perimeterBeamType === "half") {
                              perimBeamWidth = beamWidth / 2;
                            } else if (perimeterBeamType === "custom") {
                              perimBeamWidth = perimeterBeamWidth || beamWidth;
                              perimBeamDepth = perimeterBeamDepth || beamDepth;
                            }
                            
                            const perimeterLength = 2 * (roomLength + roomWidth);
                            const perimeterPieces = Math.ceil(perimeterLength / 96); // 8' pieces
                            
                            cutlist.push({
                              description: `Perimeter Beam (${perimeterBeamType === "half" ? "Half Width" : perimeterBeamType === "custom" ? "Custom" : "Full"})`,
                              length: "96",
                              width: formatDimensionDisplay(perimBeamWidth),
                              thickness: formatDimensionDisplay(perimBeamDepth),
                              quantity: perimeterPieces,
                              material: beamMaterial,
                              notes: `${formatDimensionDisplay(perimeterLength)}" total perimeter, ${perimeterBeamType} beam around ceiling edge`
                            });
                            
                            // Corner blocks for perimeter beam connections
                            cutlist.push({
                              description: "Perimeter Corner Blocks",
                              length: formatDimensionDisplay(perimBeamWidth),
                              width: formatDimensionDisplay(perimBeamWidth),
                              thickness: formatDimensionDisplay(perimBeamDepth),
                              quantity: 4,
                              material: beamMaterial,
                              notes: `Corner connection blocks for perimeter beam`
                            });
                          }

                          // Fascia trim (optional) - applied to beam sides
                          if (includeFasciaTrim) {
                            // Calculate total linear feet of beams
                            const mainBeamLength = (numberOfRows + 1) * roomLength;
                            const crossBeamLength = (boxesPerRow + 1) * roomWidth;
                            const totalBeamLength = mainBeamLength + crossBeamLength;
                            
                            // Each beam has 2 sides, so double the length
                            const totalFasciaLength = totalBeamLength * 2;
                            const fasciaPieces = Math.ceil(totalFasciaLength / 96);

                            cutlist.push({
                              description: "Fascia Trim (beam sides)",
                              length: 96,
                              width: fasciaHeight,
                              thickness: fasciaThickness,
                              quantity: fasciaPieces,
                              material: beamMaterial,
                              notes: `${totalFasciaLength}" total length, 2 sides per beam`
                            });
                          }

                          // Crown moulding (optional) - inside each coffer box
                          if (includeCrownMoulding) {
                            const perimeterPerBox = 2 * (boxWidth + boxHeight);
                            const totalCrownLength = perimeterPerBox * totalBoxes;
                            const crownPieces = Math.ceil(totalCrownLength / 96);

                            cutlist.push({
                              description: `Crown Moulding (${crownWallCoverage}" wall × ${crownCeilingCoverage}" ceiling)`,
                              length: 96,
                              width: crownWallCoverage,
                              thickness: crownCeilingCoverage,
                              quantity: crownPieces,
                              material: beamMaterial,
                              notes: `${perimeterPerBox.toFixed(1)}" per box, ${totalCrownLength.toFixed(1)}" total`
                            });
                          }

                          // Ceiling trim (optional) - additional layer on ceiling
                          if (includeCeilingTrim) {
                            // Flat stock around room perimeter
                            const roomPerimeter = 2 * (roomLength + roomWidth);
                            const flatStockPieces = Math.ceil(roomPerimeter / 96);

                            cutlist.push({
                              description: "Ceiling Flat Stock",
                              length: 96,
                              width: flatStockWidth,
                              thickness: flatStockThickness,
                              quantity: flatStockPieces,
                              material: beamMaterial,
                              notes: `${roomPerimeter}" room perimeter`
                            });

                            // Panel moulding if selected
                            if (ceilingTrimType === "flatstock_panel") {
                              const panelMouldingSize = panelMouldingProfile === "custom" ? customPanelMoulding : panelMouldingProfile;
                              const panelMouldingPieces = Math.ceil(roomPerimeter / 96);

                              cutlist.push({
                                description: `Panel Moulding (${panelMouldingSize})`,
                                length: 96,
                                width: panelMouldingSize.includes("x") ? panelMouldingSize.split("x")[0] : "1",
                                thickness: panelMouldingSize.includes("x") ? panelMouldingSize.split("x")[1] : "2",
                                quantity: panelMouldingPieces,
                                material: beamMaterial,
                                notes: `${roomPerimeter}" room perimeter, over flat stock`
                              });
                            }
                          }

                          // Panel trim (optional) - basic trim around each coffer
                          if (params.includePanelTrim) {
                            const perimeterPerPanel = 2 * (boxWidth + boxHeight);
                            const totalTrimLength = perimeterPerPanel * totalBoxes;
                            const trimPieces = Math.ceil(totalTrimLength / 96);

                            cutlist.push({
                              description: "Basic Panel Trim (around each coffer)",
                              length: 96,
                              width: params.trimWidth || 1.5,
                              thickness: params.trimThickness || "1/2",
                              quantity: trimPieces,
                              material: beamMaterial,
                              notes: `${perimeterPerPanel.toFixed(1)}" per panel, ${totalTrimLength.toFixed(1)}" total`
                            });
                          }

                          return cutlist;
                        }
                      },
                      {
                        id: "baseboard",
                        name: "Baseboard Trim",
                        generator: (params: any) => {
                          const cutlist: any[] = [];
                          const { 
                            material = "Poplar", 
                            profileHeight = 5.5, 
                            thickness = "3/4", 
                            baseboardRooms = [],
                            baseType = "1_piece",
                            includeShoe = false,
                            capHeight = 1.5
                          } = params;




                          // Generate cutlist from room-by-room configuration
                          baseboardRooms.forEach((room: any, roomIndex: number) => {
                            const roomName = room.name || `Room ${roomIndex + 1}`;
                            const pieces = room.pieces || [];
                            pieces.forEach((piece: any, pieceIndex: number) => {
                              if (!piece.length || piece.length.trim() === "") return; // Skip empty pieces
                              
                              // Parse piece length to check if under minimum cutoff
                              const lengthInches = parseFractionalInput(piece.length.toString());
                              const hasNotes = piece.notes && piece.notes.trim() !== "";
                              
                              // Skip pieces under 3" unless they have notes (reasonable minimum for usable trim pieces)
                              if (lengthInches < 3 && !hasNotes) return;
                              
                              const pieceNumber = pieceIndex + 1;
                              const leftEndText = piece.leftEnd === "miter" ? "miter" :
                                                 piece.leftEnd === "cope" ? "cope" :
                                                 piece.leftEnd === "square" ? "square" :
                                                 piece.leftEnd === "scribe" ? "scribe" : piece.leftEnd;
                              
                              const rightEndText = piece.rightEnd === "miter" ? "miter" :
                                                  piece.rightEnd === "cope" ? "cope" :
                                                  piece.rightEnd === "square" ? "square" :
                                                  piece.rightEnd === "scribe" ? "scribe" : piece.rightEnd;

                              // Parse length to inches for database storage
                              const lengthInInches = parseFractionalInput(piece.length);
                              
                              // Main baseboard piece
                              cutlist.push({
                                description: `${roomName} - Piece ${pieceNumber}, ${piece.length} left ${leftEndText}, right ${rightEndText}`,
                                length: lengthInInches,
                                width: profileHeight,
                                thickness: parseFractionalInput(thickness.toString()),
                                quantity: 1,
                                material: material,
                                notes: piece.notes && piece.notes.trim() !== "" ? piece.notes : ""
                              });

                              // Add cap piece if 2-piece base (only if main piece was included)
                              if (baseType === "2_piece") {
                                cutlist.push({
                                  description: `${roomName} - Base Cap ${pieceNumber}`,
                                  length: lengthInInches,
                                  width: capHeight,
                                  thickness: parseFractionalInput(thickness.toString()),
                                  quantity: 1,
                                  material: material,
                                  notes: `Cap for baseboard piece ${pieceNumber} - ${endTreatmentNote} - ${joineryNote}${notesText}`
                                });
                              }

                              // Add shoe moulding if selected (only if main piece was included)
                              if (includeShoe) {
                                cutlist.push({
                                  description: `${roomName} - Shoe Moulding ${pieceNumber}`,
                                  length: lengthInInches,
                                  width: 0.75,
                                  thickness: 0.5,
                                  quantity: 1,
                                  material: material,
                                  notes: `Shoe moulding for baseboard piece ${pieceNumber} - ${endTreatmentNote} - ${joineryNote}${notesText}`
                                });
                              }
                            });
                          });

                          // If no rooms configured, return empty array
                          if (cutlist.length === 0) {
                            return [{
                              description: "No baseboard pieces configured",
                              length: 0,
                              width: profileHeight,
                              thickness: parseFractionalInput(thickness.toString()),
                              quantity: 0,
                              material: material,
                              notes: "Add rooms and pieces to generate cutlist"
                            }];
                          }

                          return cutlist;
                        }
                      },
                      {
                        id: "wall_paneling",
                        name: "Wall Paneling",
                        generator: (params: any) => {
                          const { wallHeight, wallWidth, panelWidth = 12, panelHeight = 24, stileWidth = 2, railWidth = 2 } = params;
                          const cutlist = [];
                          
                          // Validate dimensions
                          if (!wallHeight || !wallWidth || wallHeight <= 0 || wallWidth <= 0) {
                            return [{
                              description: "Error: Invalid wall dimensions",
                              length: 0,
                              width: 0,
                              thickness: 0,
                              quantity: 0,
                              material: "N/A",
                              notes: "Please provide valid wall height and width"
                            }];
                          }

                          const panelsX = Math.max(1, Math.floor(wallWidth / panelWidth));
                          const panelsY = Math.max(1, Math.floor(wallHeight / panelHeight));
                          const totalPanels = panelsX * panelsY;

                          cutlist.push({
                            description: "Vertical Stiles",
                            length: panelHeight,
                            width: stileWidth,
                            thickness: params.thickness || "3/4",
                            quantity: (panelsX + 1) * panelsY,
                            material: params.material || "Hardwood",
                          });

                          cutlist.push({
                            description: "Horizontal Rails",
                            length: panelWidth,
                            width: railWidth,
                            thickness: params.thickness || "3/4",
                            quantity: (panelsY + 1) * panelsX,
                            material: params.material || "Hardwood",
                          });

                          cutlist.push({
                            description: "Wall Panels",
                            length: panelHeight - (2 * railWidth),
                            width: panelWidth - (2 * stileWidth),
                            thickness: params.panelThickness || "1/4",
                            quantity: totalPanels,
                            material: params.panelMaterial || "Plywood",
                          });

                          return cutlist;
                        }
                      },
                      {
                        id: "closets",
                        name: "Closets",
                        generator: (params: any) => {
                          const { closets = [] } = params;
                          const cutlist: any[] = [];

                          // Standard closet height
                          const closetHeight = 96; // 8 feet standard
                          const materialThickness = 0.75; // 3/4 inch

                          closets.forEach((closet: any) => {
                            const closetLabel = closet.label || "Closet";
                            const closetWidth = closet.width || 0;
                            const closetDepth = closet.depth || 0;
                            const closetType = closet.type || "linen";

                            // Validate closet dimensions
                            if (closetWidth <= 0 || closetDepth <= 0) {
                              cutlist.push({
                                description: `${closetLabel} - Error: Invalid dimensions`,
                                length: 0,
                                width: 0,
                                thickness: 0,
                                quantity: 0,
                                material: "N/A",
                                notes: `Please provide valid width and depth for ${closetLabel}`
                              });
                              return;
                            }

                            // Type-specific components
                            if (closetType === "linen") {
                              // Linen closet: 4 shelves with cleats and nosing
                              // Formula calculations per your specifications
                              const sideCleatLength = closetDepth - 3; // closet depth minus 3"
                              const rearCleatLength = closetWidth - 1.5; // closet width minus 1 1/2"
                              const shelfDepthDimension = closetDepth - 2.5; // closet depth minus 2-1/2"
                              const shelfWidthDimension = closetWidth + 0.5; // closet width plus 1/2" for scribe
                              const nosingLength = closetWidth + 0.5; // closet width plus 1/2" for scribe
                              
                              // Side cleats (1x2 lumber) - 2 per shelf
                              cutlist.push({
                                description: `${closetLabel} - Side Cleats`,
                                length: sideCleatLength,
                                width: 1.5, // 1x2 actual width
                                thickness: 0.75,
                                quantity: 8, // 2 cleats per shelf x 4 shelves
                                material: "Lumber",
                                notes: `${sideCleatLength.toFixed(2)}" long - side wall cleats (depth - 3")`
                              });
                              
                              // Rear cleats (1x2 lumber) - 1 per shelf
                              cutlist.push({
                                description: `${closetLabel} - Rear Cleats`,
                                length: rearCleatLength,
                                width: 1.5, // 1x2 actual width
                                thickness: 0.75,
                                quantity: 4, // 1 cleat per shelf x 4 shelves
                                material: "Lumber",
                                notes: `${rearCleatLength.toFixed(2)}" long - rear wall cleats (width - 1 1/2")`
                              });
                              
                              // Plywood shelves
                              cutlist.push({
                                description: `${closetLabel} - Plywood Shelves`,
                                length: shelfWidthDimension,
                                width: shelfDepthDimension,
                                thickness: 0.75,
                                quantity: 4,
                                material: "Plywood",
                                notes: `${shelfWidthDimension.toFixed(2)}" x ${shelfDepthDimension.toFixed(2)}" - with 1/2" scribe allowance`
                              });
                              
                              // Front edge nosing (1x2)
                              cutlist.push({
                                description: `${closetLabel} - Shelf Nosing`,
                                length: nosingLength,
                                width: 1.5, // 1x2 actual width
                                thickness: 0.75,
                                quantity: 4,
                                material: "Lumber",
                                notes: `${nosingLength.toFixed(2)}" long - 1x2 nosing with 1/2" scribe allowance`
                              });

                            } else if (closetType === "shelf_and_pole") {
                              // Shelf-and-pole closet: top shelf with cleats and nosing, plus hanging pole
                              // Formula calculations per your specifications
                              const sideCleatLength = closetDepth; // same as closet depth
                              const rearCleatLength = closetWidth - 1.5; // closet width minus 1 1/2"
                              const shelfLengthDimension = closetWidth + 0.5; // closet width plus 1/2"
                              const shelfWidthDimension = 12; // consistent 12" width
                              const nosingLength = closetWidth + 0.5; // same as shelf length
                              const poleLength = closetWidth - (2 * materialThickness); // inside dimension
                              
                              // Side cleats for top shelf (1x6 lumber) - 2 cleats
                              cutlist.push({
                                description: `${closetLabel} - Top Shelf Side Cleats`,
                                length: sideCleatLength,
                                width: 5.5, // 1x6 actual width
                                thickness: 0.75,
                                quantity: 2,
                                material: "Lumber",
                                notes: `${sideCleatLength.toFixed(2)}" long - side wall cleats (same as closet depth)`
                              });
                              
                              // Rear cleat for top shelf (1x6 lumber) - 1 cleat
                              cutlist.push({
                                description: `${closetLabel} - Top Shelf Rear Cleat`,
                                length: rearCleatLength,
                                width: 5.5, // 1x6 actual width
                                thickness: 0.75,
                                quantity: 1,
                                material: "Lumber",
                                notes: `${rearCleatLength.toFixed(2)}" long - rear wall cleat (width - 1 1/2")`
                              });
                              
                              // Top shelf plywood - consistent 12" width
                              cutlist.push({
                                description: `${closetLabel} - Top Shelf`,
                                length: shelfLengthDimension,
                                width: shelfWidthDimension,
                                thickness: 0.75,
                                quantity: 1,
                                material: "Plywood",
                                notes: `${shelfLengthDimension}" x ${shelfWidthDimension}" - closet width + 1/2" x 12" shelf`
                              });
                              
                              // Top shelf nosing (1x2) - consistent 12"
                              cutlist.push({
                                description: `${closetLabel} - Top Shelf Nosing`,
                                length: nosingLength,
                                width: 1.5, // 1x2 actual width
                                thickness: 0.75,
                                quantity: 1,
                                material: "Lumber",
                                notes: `${nosingLength}" long - 1x2 nosing for 12" shelf`
                              });

                              // Hanging rod (closet pole) - 1/8" smaller for bracket thickness
                              const adjustedPoleLength = poleLength - 0.125;
                              cutlist.push({
                                description: `${closetLabel} - Closet Pole`,
                                length: adjustedPoleLength,
                                width: 1.25,
                                thickness: 1.25,
                                quantity: 1,
                                material: "Hardwood",
                                notes: `${adjustedPoleLength.toFixed(3)}" long - 1-1/4" round pole (minus 1/8" for brackets)`
                              });
                            }
                          });

                          // Merge identical items (same description, dimensions, material)
                          const mergedCutlist: any[] = [];
                          
                          cutlist.forEach(item => {
                            // Create a unique key based on description (without closet label), dimensions, and material
                            const baseDescription = item.description.replace(/^[^-]+ - /, ''); // Remove "Closet X - " prefix
                            const itemKey = `${baseDescription}_${item.length}_${item.width}_${item.thickness}_${item.material}`;
                            
                            // Find existing item with same specifications
                            const existingItem = mergedCutlist.find(existing => {
                              const existingBaseDescription = existing.description.replace(/^[^-]+ - /, '');
                              const existingKey = `${existingBaseDescription}_${existing.length}_${existing.width}_${existing.thickness}_${existing.material}`;
                              return existingKey === itemKey;
                            });
                            
                            if (existingItem) {
                              // Merge quantities and update description to be generic
                              existingItem.quantity += item.quantity;
                              existingItem.description = baseDescription; // Remove specific closet reference
                              
                              // Update notes to reflect merged quantities
                              if (item.notes && !existingItem.notes.includes('(merged)')) {
                                existingItem.notes = item.notes + ' (merged from multiple closets)';
                              }
                            } else {
                              // Add new item with generic description
                              mergedCutlist.push({
                                ...item,
                                description: baseDescription
                              });
                            }
                          });

                          return mergedCutlist;
                        }
                      },
                      {
                        id: "window_trim",
                        name: "Window Trim",
                        generator: (params: any) => {
                          const cutlist: any[] = [];
                          const windows = params.windows || [];
                          const casingWidth = params.casingWidth || 3.5;
                          const windowReveal = params.windowReveal || 0.3125;
                          const casingJointType = params.casingJointType || "mitered";
                          const squareHeadReveal = params.squareHeadReveal || 0;
                          const apronWidth = params.apronWidth || 3.5;
                          
                          // Joinery method note
                          const jointMethod = params.jointMethod || "pocket_screws";
                          const joineryNote = jointMethod === "pocket_screws" ? "Pocket screw assembly" :
                                            jointMethod === "biscuits" ? "Biscuit joint assembly" :
                                            jointMethod === "both" ? "Pocket screws + biscuit joint assembly" :
                                            "Standard assembly";
                          
                          // Process each window
                          windows.forEach((window: any) => {
                            const windowHeight = window.windowHeight || 0;
                            const windowWidth = window.windowWidth || 0;
                            const windowQuantity = window.quantity || 1;
                            
                            // Side casings (legs): Window jamb height - head jamb thickness + reveal + casing width
                            const headJambThickness = 0.75; // Standard 3/4" head jamb thickness
                            let sideCasingLength;
                            let sideCasingNotes;
                            
                            if (casingJointType === "mitered") {
                              // Mitered: window jamb height - head jamb thickness + reveal + casing width (for miter long point)
                              sideCasingLength = windowHeight - headJambThickness + windowReveal + casingWidth;
                              sideCasingNotes = `Window jamb height ${formatDimensionDisplay(windowHeight)}" - head jamb ${formatDimensionDisplay(headJambThickness)}" + reveal ${formatDimensionDisplay(windowReveal)}" + casing width ${formatDimensionDisplay(casingWidth)}" (miter long point) - ${joineryNote}`;
                            } else {
                              // Square cut: window jamb height - head jamb thickness + reveal + casing width
                              sideCasingLength = windowHeight - headJambThickness + windowReveal + casingWidth;
                              sideCasingNotes = `Window jamb height ${formatDimensionDisplay(windowHeight)}" - head jamb ${formatDimensionDisplay(headJambThickness)}" + reveal ${formatDimensionDisplay(windowReveal)}" + casing width ${formatDimensionDisplay(casingWidth)}" (square cut) - ${joineryNote}`;
                            }

                            // Head casing calculation varies by joint type
                            const headCasingShortPoint = windowWidth + (windowReveal * 2);
                            let headCasingLength, headCasingNotes;
                            
                            if (casingJointType === "mitered") {
                              // Mitered: window width + reveal on both sides + casing width on both ends for miter long points
                              headCasingLength = headCasingShortPoint + (casingWidth * 2);
                              headCasingNotes = `Window width ${formatDimensionDisplay(windowWidth)}" + reveal ${formatDimensionDisplay(windowReveal * 2)}" + casing width ${formatDimensionDisplay(casingWidth * 2)}" (both miter long points) - ${joineryNote}`;
                            } else {
                              // Square cut: base calculation + optional head reveal extension
                              headCasingLength = headCasingShortPoint + (casingWidth * 2) + (squareHeadReveal * 2);
                              const revealNote = squareHeadReveal > 0 ? ` + head reveal ${formatDimensionDisplay(squareHeadReveal * 2)}"` : "";
                              headCasingNotes = `Window width ${formatDimensionDisplay(windowWidth)}" + reveal ${formatDimensionDisplay(windowReveal * 2)}" + casing width ${formatDimensionDisplay(casingWidth * 2)}"${revealNote} (square cut both ends) - ${joineryNote}`;
                            }
                            
                            // Head casing
                            const casingTypeDesc = params.casingType ? ` (${params.casingType})` : "";
                            cutlist.push({
                              description: `${window.label || "Window"} - Head Casing${casingTypeDesc}`,
                              length: formatDimensionDisplay(headCasingLength),
                              width: formatDimensionDisplay(casingWidth),
                              thickness: params.casingThickness || "11/16",
                              quantity: windowQuantity,
                              material: params.material || "Poplar",
                              notes: headCasingNotes,
                            });
                            
                            // Side casings (2 pieces per window * window quantity)
                            cutlist.push({
                              description: `${window.label || "Window"} - Side Casings${casingTypeDesc}`,
                              length: formatDimensionDisplay(sideCasingLength),
                              width: formatDimensionDisplay(casingWidth),
                              thickness: params.casingThickness || "11/16",
                              quantity: 2 * windowQuantity,
                              material: params.material || "Poplar",
                              notes: sideCasingNotes,
                            });
                            
                            // Head jamb - use window width as final dimension
                            const jambWidth = window.jambWidth || 4.5;
                            const jambMethods = params.jambMethods || [];
                            const jambMethodsNote = jambMethods.length > 0 ? ` - Joinery: ${jambMethods.join(', ')}` : "";
                            
                            cutlist.push({
                              description: `${window.label || "Window"} - Head Jamb`,
                              length: formatDimensionDisplay(windowWidth),
                              width: formatDimensionDisplay(jambWidth),
                              thickness: params.jambThickness || "3/4",
                              quantity: windowQuantity,
                              material: params.jambMaterial || params.material || "Poplar",
                              notes: `Final cut length: ${formatDimensionDisplay(windowWidth)}"${jambMethodsNote}`,
                            });

                            // Jamb legs (side jambs) - use window height as final dimension
                            cutlist.push({
                              description: `${window.label || "Window"} - Jamb Legs (Side Jambs)`,
                              length: formatDimensionDisplay(windowHeight),
                              width: formatDimensionDisplay(jambWidth),
                              thickness: params.jambThickness || "3/4",
                              quantity: 2 * windowQuantity,
                              material: params.jambMaterial || params.material || "Poplar",
                              notes: `Final cut length: ${formatDimensionDisplay(windowHeight)}"${jambMethodsNote}`,
                            });

                            // Sill - head casing + sill reveal on both sides
                            const sillReveal = params.sillOverhang || 1;
                            const sillLength = windowWidth + (casingWidth * 2) + (windowReveal * 2) + (sillReveal * 2);
                            cutlist.push({
                              description: `${window.label || "Window"} - Sill`,
                              length: formatDimensionDisplay(sillLength),
                              width: formatDimensionDisplay(params.sillWidth || 6),
                              thickness: params.sillThickness || "1 1/8",
                              quantity: windowQuantity,
                              material: params.sillMaterial || params.material || "Poplar",
                              notes: `Head jamb ${formatDimensionDisplay(windowWidth)}" + casing ${formatDimensionDisplay(casingWidth * 2)}" (both sides) + reveal ${formatDimensionDisplay(windowReveal * 2)}" + sill reveal ${formatDimensionDisplay(sillReveal * 2)}" (both sides)`,
                            });
                            
                            // Window apron (sill trim) - same quantity as head casing
                            const apronLength = windowWidth + (casingWidth * 2);
                            cutlist.push({
                              description: `${window.label || "Window"} - Apron (Sill Trim)`,
                              length: formatDimensionDisplay(apronLength),
                              width: formatDimensionDisplay(apronWidth),
                              thickness: params.casingThickness || "11/16",
                              quantity: windowQuantity, // Same as head casing
                              material: params.apronMaterial || params.material || "Poplar",
                              notes: `Window width ${formatDimensionDisplay(windowWidth)}" + casing width ${formatDimensionDisplay(casingWidth * 2)}" (both sides) - ${joineryNote}`,
                            });
                          });
                          
                          // Consolidate identical pieces while preserving window information
                          const consolidatedCutlist: any[] = [];
                          const itemMap = new Map();
                          
                          cutlist.forEach(item => {
                            const key = `${item.length}_${item.width}_${item.thickness}_${item.material}`;
                            if (itemMap.has(key)) {
                              const existing = itemMap.get(key);
                              existing.quantity += item.quantity;
                              // Combine descriptions to show which windows
                              if (!existing.description.includes(" + ")) {
                                existing.description = existing.description.replace(/ - /, " + " + item.description.split(" - ")[0] + " - ");
                              } else {
                                const parts = existing.description.split(" - ");
                                const windowPart = parts[0] + " + " + item.description.split(" - ")[0];
                                existing.description = windowPart + " - " + parts[1];
                              }
                            } else {
                              itemMap.set(key, { ...item });
                            }
                          });
                          
                          itemMap.forEach(item => consolidatedCutlist.push(item));
                          return consolidatedCutlist;
                        }
                      },

                    ].find(g => g.id === selectedGenerator);

                    if (generator) {
                      // Validate required fields based on generator type
                      let missingFields = [];
                      
                      if (selectedGenerator === "door_trim") {
                        if (!generatorParams.doors || generatorParams.doors.length === 0) missingFields.push("At least one door must be added");
                        if (!generatorParams.casingWidth || generatorParams.casingWidth <= 0) missingFields.push("Casing Width");
                        if (!generatorParams.doorReveal || generatorParams.doorReveal <= 0) missingFields.push("Door Reveal");
                        
                        // Validate each door
                        generatorParams.doors?.forEach((door: any, index: number) => {
                          if (!door.label) missingFields.push(`Door ${index + 1} label`);
                          if (!door.quantity || door.quantity <= 0) missingFields.push(`Door ${index + 1} quantity`);
                          if (!door.jambHeight || door.jambHeight <= 0) missingFields.push(`Door ${index + 1} jamb height`);
                          if (!door.jambWidth || door.jambWidth <= 0) missingFields.push(`Door ${index + 1} jamb width`);
                        });

                      } else if (selectedGenerator === "closets") {
                        if (!generatorParams.closets || generatorParams.closets.length === 0) {
                          missingFields.push("At least one closet configuration");
                        } else {
                          generatorParams.closets.forEach((closet: any, index: number) => {
                            if (!closet.width || closet.width <= 0) missingFields.push(`Closet ${index + 1} width`);
                            if (!closet.depth || closet.depth <= 0) missingFields.push(`Closet ${index + 1} depth`);
                            if (!closet.type) missingFields.push(`Closet ${index + 1} type`);
                          });
                        }
                      } else if (selectedGenerator === "baseboard") {
                        if (!generatorParams.baseboardRooms || generatorParams.baseboardRooms.length === 0) {
                          missingFields.push("At least one room must be added");
                        } else {
                          // Validate each room has at least one piece with valid dimensions
                          generatorParams.baseboardRooms.forEach((room: any, roomIndex: number) => {
                            if (!room.name || room.name.trim() === "") {
                              missingFields.push(`Room ${roomIndex + 1} name`);
                            }
                            if (!room.pieces || room.pieces.length === 0) {
                              missingFields.push(`Room "${room.name || roomIndex + 1}" must have at least one piece`);
                            } else {
                              room.pieces.forEach((piece: any, pieceIndex: number) => {
                                if (!piece.length || piece.length.trim() === "") {
                                  missingFields.push(`Room "${room.name}" Piece ${pieceIndex + 1} length`);
                                }
                              });
                            }
                          });
                        }
                      } else if (selectedGenerator === "coffered_ceilings") {
                        if (!generatorParams.roomLength || generatorParams.roomLength <= 0) missingFields.push("Room Length");
                        if (!generatorParams.roomWidth || generatorParams.roomWidth <= 0) missingFields.push("Room Width");
                        if (!generatorParams.totalBoxes || generatorParams.totalBoxes <= 0) missingFields.push("Total Number of Boxes");
                        if (!generatorParams.beamWidth || generatorParams.beamWidth <= 0) missingFields.push("Beam Width");
                        if (!generatorParams.beamDepth || generatorParams.beamDepth <= 0) missingFields.push("Beam Depth");
                        
                        // Additional validations for layout types
                        if (generatorParams.layoutType === "rectangular" || generatorParams.layoutType === "custom") {
                          if (!generatorParams.boxesPerRow || generatorParams.boxesPerRow <= 0) missingFields.push("Boxes Per Row");
                          if (generatorParams.layoutType === "custom" && (!generatorParams.numberOfRows || generatorParams.numberOfRows <= 0)) {
                            missingFields.push("Number of Rows");
                          }
                        }
                      }
                      
                      if (missingFields.length > 0) {
                        toast({
                          title: "Missing Required Fields",
                          description: `Please fill in: ${missingFields.join(", ")}`,
                          variant: "destructive",
                        });
                        return;
                      }
                      
                      try {
                        // Ensure all numeric values are properly set for the generator
                        const preparedParams = {
                          ...generatorParams,
                          // Make sure numeric values are available under the expected field names
                          roomLength: generatorParams.roomLength || 0,
                          roomWidth: generatorParams.roomWidth || 0,
                          beamWidth: generatorParams.beamWidth || 0,
                          beamDepth: generatorParams.beamDepth || 0,
                          perimeterBeamWidth: generatorParams.perimeterBeamWidth || generatorParams.beamWidth || 0,
                          perimeterBeamDepth: generatorParams.perimeterBeamDepth || generatorParams.beamDepth || 0,
                        };
                        
                        const items = generator.generator(preparedParams);
                        
                        const cutlistData = {
                          name: `${generator.name} - ${new Date().toLocaleDateString()}`,
                          jobId: generatorParams.jobId || "",
                          type: selectedGenerator,
                          status: "active",
                          configuration: JSON.stringify(preparedParams),
                        };

                        const response = await apiRequest("POST", "/api/cutlists", cutlistData);
                        const cutlist = await response.json();

                        for (const item of items) {
                          await apiRequest("POST", `/api/cutlists/${cutlist.id}/items`, {
                            ...item,
                            cutlistId: cutlist.id,
                            // Ensure all dimensions are strings for decimal schema validation
                            length: typeof item.length === 'number' ? item.length.toString() : item.length || "0",
                            width: typeof item.width === 'number' ? item.width.toString() : item.width || "0", 
                            thickness: typeof item.thickness === 'number' ? item.thickness.toString() : item.thickness || "3/4",
                          });
                        }

                        queryClient.invalidateQueries({ queryKey: ["/api/cutlists"] });
                        setShowGenerator(false);
                        setGeneratorParams({});
                        setSelectedGenerator("");
                        
                        toast({
                          title: "Cutlist Generated",
                          description: `Generated ${items.length} items for ${generator.name}`,
                        });
                      } catch (error) {
                        toast({
                          title: "Generation Failed",
                          description: "Could not generate cutlist",
                          variant: "destructive",
                        });
                      }
                    }
                  }}
                >
                  <Calculator size={16} className="mr-2" />
                  Generate Cutlist
                </Button>
                <Button variant="outline" onClick={() => setShowGenerator(false)}>
                  Cancel
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Optimization Dialog */}
      <Dialog open={showOptimizer} onOpenChange={setShowOptimizer}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              {t("cutlistOptimizer", displayLang)} - Advanced Material Optimization
            </DialogTitle>
          </DialogHeader>
          
          <Tabs defaultValue="settings" className="mt-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="settings">Optimization Settings</TabsTrigger>
              <TabsTrigger value="results">Cut Optimization Results</TabsTrigger>
              <TabsTrigger value="diagrams">Cut Diagrams</TabsTrigger>
            </TabsList>
            
            <TabsContent value="settings" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-4">
                  <h4 className="font-semibold mb-3">Material Settings</h4>
                  <div className="space-y-3">
                    <div>
                      <Label>Standard Lengths (feet)</Label>
                      <Input 
                        value={optimizationSettings.standardLengths.join(', ')}
                        onChange={(e) => setOptimizationSettings(prev => ({
                          ...prev,
                          standardLengths: e.target.value.split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v))
                        }))}
                        placeholder="8, 10, 12, 16"
                      />
                    </div>
                    <div>
                      <Label>Saw Kerf (inches)</Label>
                      <Input 
                        type="number" 
                        step="0.001"
                        value={optimizationSettings.sawKerf}
                        onChange={(e) => setOptimizationSettings(prev => ({
                          ...prev,
                          sawKerf: parseFloat(e.target.value) || 0.125
                        }))}
                      />
                    </div>
                    <div>
                      <Label>Minimum Waste Length (inches)</Label>
                      <Input 
                        type="number"
                        value={optimizationSettings.minimumWaste}
                        onChange={(e) => setOptimizationSettings(prev => ({
                          ...prev,
                          minimumWaste: parseFloat(e.target.value) || 6
                        }))}
                      />
                    </div>
                  </div>
                </Card>
                
                <Card className="p-4">
                  <h4 className="font-semibold mb-3">Select Cutlist to Optimize</h4>
                  <Select 
                    value={selectedCutlistForOptimization}
                    onValueChange={setSelectedCutlistForOptimization}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a cutlist to optimize" />
                    </SelectTrigger>
                    <SelectContent>
                      {cutlists.map((cutlist) => (
                        <SelectItem key={cutlist.id} value={cutlist.id}>
                          {cutlist.name} - {cutlistTypes.find(t => t.id === cutlist.type)?.name || cutlist.type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  {selectedCutlistForOptimization && (
                    <Button 
                      className="w-full mt-4" 
                      onClick={() => {
                        const cutlist = cutlists.find(c => c.id === selectedCutlistForOptimization);
                        const items = cutlistItems[selectedCutlistForOptimization] || [];
                        if (cutlist && items.length > 0) {
                          console.log('Items to optimize:', items);
                          const results = optimizeCutlist(items, optimizationSettings);
                          console.log('Optimization Results:', results);
                          setOptimizationResults(results);
                          const totalBoards = results.reduce((sum, r) => sum + r.boardsNeeded, 0);
                          toast({
                            title: "Optimization Complete",
                            description: `Generated cutting plan with ${totalBoards} boards`,
                          });
                        }
                      }}
                    >
                      <Scissors className="h-4 w-4 mr-2" />
                      Run Optimization
                    </Button>
                  )}
                </Card>
              </div>
            </TabsContent>
            
            <TabsContent value="results" className="space-y-4">
              {optimizationResults.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4" />
                  <p>No optimization results yet</p>
                  <p className="text-sm mt-2">Select a cutlist and run optimization to see results</p>
                </div>
              ) : (() => {
                const results = optimizationResults;
                
                return (
                  <div className="space-y-6">
                    {results.map((materialResult, materialIndex) => (
                      <Card key={materialIndex} className="p-6">
                        <h4 className="font-semibold text-lg mb-4">
                          {materialResult.material} - {materialResult.thickness}" thick
                        </h4>
                        
                        <div className="grid grid-cols-3 gap-4 mb-6">
                          <div className="text-center">
                            <p className="text-2xl font-bold text-primary">{materialResult.boardsNeeded}</p>
                            <p className="text-sm text-gray-600">Boards Needed</p>
                          </div>
                          <div className="text-center">
                            <p className="text-2xl font-bold text-orange-600">{materialResult.wastePercentage.toFixed(1)}%</p>
                            <p className="text-sm text-gray-600">{t("wastePercentage", displayLang)}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-2xl font-bold text-green-600">{materialResult.totalBoardFeet.toFixed(1)}</p>
                            <p className="text-sm text-gray-600">{t("boardFeet", displayLang)}</p>
                          </div>
                        </div>
                        
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Board #</TableHead>
                              <TableHead>Length</TableHead>
                              <TableHead>Pieces to Cut</TableHead>
                              <TableHead>Waste</TableHead>
                              <TableHead>Utilization</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {materialResult.cuts.map((cut, cutIndex) => (
                              <TableRow key={cutIndex}>
                                <TableCell>{cutIndex + 1}</TableCell>
                                <TableCell>{(cut.boardLength / 12).toFixed(0)}'</TableCell>
                                <TableCell>
                                  {cut.pieces.map(piece => `${piece.quantity}x ${piece.length.toFixed(1)}"`).join(', ')}
                                </TableCell>
                                <TableCell>{cut.waste.toFixed(1)}"</TableCell>
                                <TableCell>
                                  <Badge variant={cut.utilization > 80 ? "default" : "secondary"}>
                                    {cut.utilization.toFixed(1)}%
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </Card>
                    ))}
                  </div>
                );
              })()}
            </TabsContent>
            
            <TabsContent value="diagrams" className="space-y-4">
              <div className="text-center py-8 text-gray-500">
                <Grid className="h-12 w-12 mx-auto mb-4" />
                <h4 className="font-semibold mb-2">{t("cutDiagram", displayLang)}</h4>
                <p>Visual cut diagrams will be displayed here</p>
                <p className="text-sm mt-2">Coming soon: Interactive cutting diagrams with nesting optimization</p>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>


    </div>
  );
}
