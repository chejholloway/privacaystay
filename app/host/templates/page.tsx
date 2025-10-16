"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  FileText as Template,
  Plus,
  Edit,
  Trash2,
  Copy,
  Search,
  Star,
  BarChart3,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMessaging } from "@/hooks/use-messaging";
import {
  MessageTemplate,
  TemplateCategory,
  DEFAULT_TEMPLATES,
} from "@/lib/messaging-service";
import { useToast } from "@/hooks/use-toast";

const categoryLabels = {
  booking_confirmation: "Booking Confirmation",
  pre_arrival: "Pre-Arrival",
  check_in: "Check-In",
  during_stay: "During Stay",
  check_out: "Check-Out",
  post_stay: "Post-Stay",
  inquiry_response: "Inquiry Response",
  cancellation: "Cancellation",
  general: "General",
};

interface TemplateFormData {
  name: string;
  subject: string;
  content: string;
  category: TemplateCategory;
}

function TemplateCard({
  template,
  onEdit,
  onDelete,
  onDuplicate,
}: {
  template: MessageTemplate;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{template.name}</CardTitle>
            <p className="text-sm text-slate-600 mt-1">{template.subject}</p>
          </div>
          <Badge variant="outline">{categoryLabels[template.category]}</Badge>
        </div>
      </CardHeader>

      <CardContent>
        <p className="text-sm text-slate-700 mb-4 line-clamp-3">
          {template.content}
        </p>

        <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <BarChart3 className="h-3 w-3" />
              Used {template.usageCount} times
            </span>
            <span>{template.variables.length} variables</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Edit className="h-3 w-3 mr-1" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={onDuplicate}>
            <Copy className="h-3 w-3 mr-1" />
            Duplicate
          </Button>
          <Button variant="outline" size="sm" onClick={onDelete}>
            <Trash2 className="h-3 w-3 mr-1" />
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function TemplateFormModal({
  template,
  isOpen,
  onSave,
  onClose,
}: {
  template?: MessageTemplate;
  isOpen: boolean;
  onSave: (data: TemplateFormData) => void;
  onClose: () => void;
}) {
  const [formData, setFormData] = useState<TemplateFormData>({
    name: "",
    subject: "",
    content: "",
    category: "general",
  });

  useEffect(() => {
    if (template) {
      setFormData({
        name: template.name,
        subject: template.subject,
        content: template.content,
        category: template.category,
      });
    } else {
      setFormData({
        name: "",
        subject: "",
        content: "",
        category: "general",
      });
    }
  }, [template, isOpen]);

  const handleSave = () => {
    if (!formData.name.trim() || !formData.content.trim()) {
      return;
    }
    onSave(formData);
  };

  const extractVariables = (content: string): string[] => {
    const matches = content.match(/\{(\w+)\}/g);
    if (!matches) {
      return [];
    }

    const uniqueMatches = new Set(matches.map((match) => match.slice(1, -1)));
    return Array.from(uniqueMatches);
  };

  const variables = extractVariables(formData.content);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {template ? "Edit Template" : "Create New Template"}
          </DialogTitle>
          <DialogDescription>
            Create reusable message templates with variables like{" "}
            {"{guestName}"} and {"{propertyName}"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Template Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g., Welcome Message"
              />
            </div>

            <div>
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value: TemplateCategory) =>
                  setFormData((prev) => ({ ...prev, category: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(categoryLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="subject">Subject Line</Label>
            <Input
              id="subject"
              value={formData.subject}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, subject: e.target.value }))
              }
              placeholder="e.g., Welcome to {propertyName}!"
            />
          </div>

          <div>
            <Label htmlFor="content">Message Content</Label>
            <Textarea
              id="content"
              value={formData.content}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, content: e.target.value }))
              }
              placeholder="Write your message template here. Use {variableName} for dynamic content."
              rows={8}
            />
          </div>

          {variables.length > 0 && (
            <div>
              <Label>Variables Found ({variables.length})</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {variables.map((variable) => (
                  <Badge key={variable} variant="secondary">
                    {"{" + variable + "}"}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">
              Common Variables:
            </h4>
            <div className="grid grid-cols-3 gap-2 text-sm text-blue-800">
              <span>{"{guestName}"}</span>
              <span>{"{hostName}"}</span>
              <span>{"{propertyName}"}</span>
              <span>{"{checkInDate}"}</span>
              <span>{"{checkOutDate}"}</span>
              <span>{"{checkInTime}"}</span>
              <span>{"{propertyAddress}"}</span>
              <span>{"{wifiName}"}</span>
              <span>{"{wifiPassword}"}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!formData.name.trim() || !formData.content.trim()}
          >
            {template ? "Update Template" : "Create Template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function HostTemplatesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    TemplateCategory | "all"
  >("all");
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] =
    useState<MessageTemplate | null>(null);

  const { templates, loadTemplates } = useMessaging({
    userId: user?.id || "",
    autoLoad: true,
  });

  useEffect(() => {
    if (user && !user.is_host) {
      router.push("/profile");
    }
  }, [user, router]);

  const categories = Array.from(new Set(templates.map((t) => t.category)));

  const filteredTemplates = templates.filter((template) => {
    const matchesSearch =
      !searchQuery ||
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.content.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === "all" || template.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleCreateTemplate = () => {
    setEditingTemplate(null);
    setShowForm(true);
  };

  const handleEditTemplate = (template: MessageTemplate) => {
    setEditingTemplate(template);
    setShowForm(true);
  };

  const handleDuplicateTemplate = (template: MessageTemplate) => {
    setEditingTemplate({
      ...template,
      id: "",
      name: `${template.name} (Copy)`,
      usageCount: 0,
    });
    setShowForm(true);
  };

  const handleDeleteTemplate = (template: MessageTemplate) => {
    // In a real implementation, this would call the API
    toast({
      title: "Template deleted",
      description: `"${template.name}" has been deleted.`,
    });
  };

  const handleSaveTemplate = (data: TemplateFormData) => {
    // In a real implementation, this would call the API
    toast({
      title: editingTemplate ? "Template updated" : "Template created",
      description: `"${data.name}" has been ${editingTemplate ? "updated" : "created"}.`,
    });
    setShowForm(false);
    setEditingTemplate(null);
  };

  const handleLoadDefaults = () => {
    // In a real implementation, this would initialize default templates
    toast({
      title: "Default templates loaded",
      description: `${DEFAULT_TEMPLATES.length} default templates have been added to your account.`,
    });
  };

  if (!user?.is_host) {
    return null;
  }

  return (
    <ProtectedRoute>
      <div className="bg-slate-50 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
                <Template className="h-8 w-8" />
                Message Templates
              </h1>
              <p className="text-slate-600 mt-1">
                Create and manage reusable message templates for faster
                communication
              </p>
            </div>

            <div className="flex items-center gap-2">
              {templates.length === 0 && (
                <Button variant="outline" onClick={handleLoadDefaults}>
                  <Star className="w-4 h-4 mr-2" />
                  Load Defaults
                </Button>
              )}

              <Button onClick={handleCreateTemplate}>
                <Plus className="w-4 h-4 mr-2" />
                New Template
              </Button>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select
              value={selectedCategory}
              onValueChange={(value: TemplateCategory | "all") =>
                setSelectedCategory(value)
              }
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  All Categories ({templates.length})
                </SelectItem>
                {categories.map((category) => {
                  const count = templates.filter(
                    (t) => t.category === category
                  ).length;
                  return (
                    <SelectItem key={category} value={category}>
                      {categoryLabels[category]} ({count})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Templates Grid */}
          {filteredTemplates.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Template className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                <h3 className="text-xl font-semibold mb-2">
                  {templates.length === 0
                    ? "No templates yet"
                    : "No templates found"}
                </h3>
                <p className="text-slate-600 mb-6">
                  {templates.length === 0
                    ? "Create your first message template to speed up guest communication"
                    : "Try adjusting your search or filter criteria"}
                </p>
                {templates.length === 0 && (
                  <div className="flex items-center justify-center gap-3">
                    <Button onClick={handleLoadDefaults} variant="outline">
                      <Star className="w-4 h-4 mr-2" />
                      Load Default Templates
                    </Button>
                    <Button onClick={handleCreateTemplate}>
                      <Plus className="w-4 h-4 mr-2" />
                      Create Template
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTemplates.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onEdit={() => handleEditTemplate(template)}
                  onDelete={() => handleDeleteTemplate(template)}
                  onDuplicate={() => handleDuplicateTemplate(template)}
                />
              ))}
            </div>
          )}

          {/* Template Form Modal */}
          <TemplateFormModal
            template={editingTemplate || undefined}
            isOpen={showForm}
            onSave={handleSaveTemplate}
            onClose={() => {
              setShowForm(false);
              setEditingTemplate(null);
            }}
          />
        </div>
      </div>
    </ProtectedRoute>
  );
}
