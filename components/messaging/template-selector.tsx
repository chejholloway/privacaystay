// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  FileText as Template,
  Search,
  Star,
  Clock,
  MessageSquare,
  Calendar,
  Home,
  CheckCircle,
  X,
} from "lucide-react";
import {
  MessageTemplate,
  Conversation,
  TemplateCategory,
} from "@/lib/messaging-service";
import { cn } from "@/lib/utils";

interface TemplateSelectorProps {
  templates: MessageTemplate[];
  conversation: Conversation;
  onSelect: (templateId: string, variables: Record<string, string>) => void;
  onClose: () => void;
}

const categoryIcons = {
  booking_confirmation: CheckCircle,
  pre_arrival: Calendar,
  check_in: Home,
  during_stay: MessageSquare,
  check_out: Clock,
  post_stay: Star,
  inquiry_response: MessageSquare,
  cancellation: X,
  general: Template,
};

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

function TemplateCard({
  template,
  onSelect,
}: {
  template: MessageTemplate;
  onSelect: () => void;
}) {
  const Icon = categoryIcons[template.category];

  return (
    <div
      className="p-4 border rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
      onClick={onSelect}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-slate-500" />
          <h3 className="font-medium text-sm">{template.name}</h3>
        </div>
        <Badge variant="outline" className="text-xs">
          {categoryLabels[template.category]}
        </Badge>
      </div>

      <p className="text-xs text-slate-600 mb-2 line-clamp-2">
        {template.content.substring(0, 100)}...
      </p>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Used {template.usageCount} times</span>
        <span>{template.variables.length} variables</span>
      </div>
    </div>
  );
}

function VariableForm({
  template,
  conversation,
  onSubmit,
  onCancel,
}: {
  template: MessageTemplate;
  conversation: Conversation;
  onSubmit: (variables: Record<string, string>) => void;
  onCancel: () => void;
}) {
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState("");

  // Initialize variables with default values from conversation
  React.useEffect(() => {
    const defaultVariables: Record<string, string> = {};

    template.variables.forEach((variable) => {
      switch (variable) {
        case "guestName":
          defaultVariables[variable] = conversation.guest?.full_name || "";
          break;
        case "hostName":
          defaultVariables[variable] = conversation.host?.full_name || "";
          break;
        case "propertyName":
          defaultVariables[variable] = conversation.property?.title || "";
          break;
        case "checkInDate":
          defaultVariables[variable] = conversation.booking?.check_in
            ? new Date(conversation.booking.check_in).toLocaleDateString()
            : "";
          break;
        case "checkOutDate":
          defaultVariables[variable] = conversation.booking?.check_out
            ? new Date(conversation.booking.check_out).toLocaleDateString()
            : "";
          break;
        case "checkInTime":
          defaultVariables[variable] = "3:00 PM";
          break;
        case "checkOutTime":
          defaultVariables[variable] = "11:00 AM";
          break;
        case "propertyAddress":
          defaultVariables[variable] = "Property address will be provided";
          break;
        case "accessInstructions":
          defaultVariables[variable] = "Access instructions will be provided";
          break;
        case "keyReturnInstructions":
          defaultVariables[variable] =
            "Please leave keys on the kitchen counter";
          break;
        case "wifiName":
          defaultVariables[variable] = "PropertyWiFi";
          break;
        case "wifiPassword":
          defaultVariables[variable] = "password123";
          break;
        case "parkingInstructions":
          defaultVariables[variable] = "Free parking available in driveway";
          break;
        case "localRecommendation1":
          defaultVariables[variable] = "Great restaurant nearby";
          break;
        case "localRecommendation2":
          defaultVariables[variable] = "Beautiful hiking trail";
          break;
        case "localRecommendation3":
          defaultVariables[variable] = "Local farmers market";
          break;
        case "propertyHighlight1":
          defaultVariables[variable] = "Spacious and comfortable";
          break;
        case "propertyHighlight2":
          defaultVariables[variable] = "Great location";
          break;
        case "propertyHighlight3":
          defaultVariables[variable] = "All amenities included";
          break;
        case "totalCost":
          defaultVariables[variable] = "500";
          break;
        default:
          defaultVariables[variable] = "";
      }
    });

    setVariables(defaultVariables);
  }, [template, conversation]);

  // Update preview when variables change
  React.useEffect(() => {
    let previewContent = template.content;
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{${key}}`, "g");
      previewContent = previewContent.replace(regex, value || `{${key}}`);
    });
    setPreview(previewContent);
  }, [template, variables]);

  const handleVariableChange = (variable: string, value: string) => {
    setVariables((prev) => ({ ...prev, [variable]: value }));
  };

  const handleSubmit = () => {
    onSubmit(variables);
  };

  const isComplete = template.variables.every((variable) =>
    variables[variable]?.trim()
  );

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-medium mb-2">{template.name}</h3>
        <p className="text-sm text-slate-600 mb-4">{template.subject}</p>
      </div>

      {template.variables.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Fill in the details:</h4>
          <div className="grid grid-cols-1 gap-3 max-h-40 overflow-y-auto">
            {template.variables.map((variable) => (
              <div key={variable}>
                <Label htmlFor={variable} className="text-xs">
                  {variable
                    .replace(/([A-Z])/g, " $1")
                    .replace(/^./, (str) => str.toUpperCase())}
                </Label>
                <Input
                  id={variable}
                  value={variables[variable] || ""}
                  onChange={(e) =>
                    handleVariableChange(variable, e.target.value)
                  }
                  placeholder={`Enter ${variable}`}
                  className="text-sm"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <Separator />

      <div>
        <h4 className="text-sm font-medium mb-2">Preview:</h4>
        <div className="bg-slate-50 p-3 rounded-lg max-h-40 overflow-y-auto">
          <p className="text-sm whitespace-pre-wrap">{preview}</p>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={!isComplete}>
          Send Message
        </Button>
      </div>
    </div>
  );
}

export function TemplateSelector({
  templates,
  conversation,
  onSelect,
  onClose,
}: TemplateSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    TemplateCategory | "all"
  >("all");
  const [selectedTemplate, setSelectedTemplate] =
    useState<MessageTemplate | null>(null);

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

  const handleTemplateSelect = (template: MessageTemplate) => {
    setSelectedTemplate(template);
  };

  const handleVariableSubmit = (variables: Record<string, string>) => {
    if (selectedTemplate) {
      onSelect(selectedTemplate.id, variables);
    }
  };

  const handleBack = () => {
    setSelectedTemplate(null);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Template className="h-5 w-5" />
            {selectedTemplate
              ? "Customize Template"
              : "Choose Message Template"}
          </DialogTitle>
          <DialogDescription>
            {selectedTemplate
              ? "Fill in the details and preview your message before sending"
              : "Select a pre-written template to speed up your messaging"}
          </DialogDescription>
        </DialogHeader>

        {selectedTemplate ? (
          <VariableForm
            template={selectedTemplate}
            conversation={conversation}
            onSubmit={handleVariableSubmit}
            onCancel={handleBack}
          />
        ) : (
          <div className="space-y-4">
            {/* Search and Filter */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant={selectedCategory === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory("all")}
                >
                  All ({templates.length})
                </Button>
                {categories.map((category) => {
                  const count = templates.filter(
                    (t) => t.category === category
                  ).length;
                  return (
                    <Button
                      key={category}
                      variant={
                        selectedCategory === category ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => setSelectedCategory(category)}
                    >
                      {categoryLabels[category]} ({count})
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Templates Grid */}
            <ScrollArea className="h-96">
              {filteredTemplates.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Template className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                  <p className="text-lg font-medium mb-2">No templates found</p>
                  <p className="text-sm">
                    {searchQuery
                      ? "Try adjusting your search"
                      : "No templates available for this category"}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {filteredTemplates.map((template) => (
                    <TemplateCard
                      key={template.id}
                      template={template}
                      onSelect={() => handleTemplateSelect(template)}
                    />
                  ))}
                </div>
              )}
            </ScrollArea>

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
