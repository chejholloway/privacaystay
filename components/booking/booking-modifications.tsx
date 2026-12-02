"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Clock,
  Calendar,
  Users,
  DollarSign,
  Check,
  X,
  MessageSquare,
  AlertCircle,
} from "lucide-react";
import { BookingModification } from "@/lib/booking-management";
import { format } from "date-fns";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface BookingModificationsProps {
  modifications: BookingModification[];
  userRole: "host" | "guest";
  userId: string;
  onRespond: (
    modificationId: string,
    approved: boolean,
    response?: string
  ) => Promise<void>;
  loading?: boolean;
}

export function BookingModifications({
  modifications,
  userRole,
  userId,
  onRespond,
  loading = false,
}: BookingModificationsProps) {
  const [responseText, setResponseText] = useState("");
  const [_respondingTo, setRespondingTo] = useState<string | null>(null);

  const handleRespond = async (modificationId: string, approved: boolean) => {
    await onRespond(modificationId, approved, responseText);
    setResponseText("");
    setRespondingTo(null);
  };

  const getModificationIcon = (type: string) => {
    switch (type) {
      case "date_change":
        return <Calendar className="h-4 w-4" />;
      case "guest_count_change":
        return <Users className="h-4 w-4" />;
      case "cancellation":
        return <X className="h-4 w-4" />;
      case "early_checkout":
        return <Clock className="h-4 w-4" />;
      case "late_checkout":
        return <Clock className="h-4 w-4" />;
      default:
        return <MessageSquare className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary";
      case "approved":
        return "default";
      case "declined":
        return "destructive";
      case "expired":
        return "outline";
      default:
        return "outline";
    }
  };

  const formatModificationDetails = (modification: BookingModification) => {
    switch (modification.modificationType) {
      case "date_change":
        return (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium text-gray-600">Original Dates</p>
                <p>
                  {format(new Date(modification.originalData.checkIn), "MMM d")}{" "}
                  -{" "}
                  {format(
                    new Date(modification.originalData.checkOut),
                    "MMM d"
                  )}
                </p>
              </div>
              <div>
                <p className="font-medium text-gray-600">Requested Dates</p>
                <p>
                  {format(
                    new Date(modification.requestedData.checkIn),
                    "MMM d"
                  )}{" "}
                  -{" "}
                  {format(
                    new Date(modification.requestedData.checkOut),
                    "MMM d"
                  )}
                </p>
              </div>
            </div>
          </div>
        );

      case "guest_count_change":
        return (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium text-gray-600">
                  Original Guest Count
                </p>
                <p>{modification.originalData.guests} guests</p>
              </div>
              <div>
                <p className="font-medium text-gray-600">
                  Requested Guest Count
                </p>
                <p>{modification.requestedData.guests} guests</p>
              </div>
            </div>
          </div>
        );

      case "cancellation":
        return (
          <div className="flex items-center space-x-2 text-sm text-red-600">
            <AlertCircle className="h-4 w-4" />
            <span>Booking cancellation requested</span>
          </div>
        );

      case "early_checkout":
        return (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium text-gray-600">Original Check-out</p>
                <p>
                  {format(
                    new Date(modification.originalData.checkOut),
                    "MMM d"
                  )}
                </p>
              </div>
              <div>
                <p className="font-medium text-gray-600">Requested Check-out</p>
                <p>
                  {format(
                    new Date(modification.requestedData.checkOut),
                    "MMM d"
                  )}
                </p>
              </div>
            </div>
          </div>
        );

      case "late_checkout":
        return (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium text-gray-600">Original Check-out</p>
                <p>
                  {format(
                    new Date(modification.originalData.checkOut),
                    "MMM d"
                  )}
                </p>
              </div>
              <div>
                <p className="font-medium text-gray-600">Requested Check-out</p>
                <p>
                  {format(
                    new Date(modification.requestedData.checkOut),
                    "MMM d"
                  )}
                </p>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (modifications.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Modifications</CardTitle>
          <CardDescription>
            No modification requests for this booking
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Modification Requests</CardTitle>
        <CardDescription>
          {modifications.length} modification
          {modifications.length !== 1 ? "s" : ""} for this booking
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {modifications.map((modification) => {
          const canRespond =
            userRole === "host" &&
            modification.requestedBy !== userId &&
            modification.status === "pending";

          return (
            <div
              key={modification.id}
              className="border rounded-lg p-4 space-y-3"
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {getModificationIcon(modification.modificationType)}
                  <span className="font-medium capitalize">
                    {modification.modificationType.replace("_", " ")}
                  </span>
                </div>
                <Badge variant={getStatusColor(modification.status)}>
                  {modification.status}
                </Badge>
              </div>

              {/* Details */}
              {formatModificationDetails(modification)}

              {/* Price Adjustment */}
              {modification.priceAdjustment !== 0 && (
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">Price Adjustment:</span>
                  <div className="flex items-center">
                    <DollarSign className="h-4 w-4 mr-1" />
                    <span
                      className={`font-semibold ${
                        modification.priceAdjustment > 0
                          ? "text-red-600"
                          : "text-green-600"
                      }`}
                    >
                      {modification.priceAdjustment > 0 ? "+" : ""}
                      {modification.priceAdjustment}
                    </span>
                  </div>
                </div>
              )}

              {/* Reason */}
              {modification.reason && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-600">Reason:</p>
                  <p className="text-sm text-gray-800">{modification.reason}</p>
                </div>
              )}

              {/* Host Response */}
              {modification.hostResponse && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-600">
                    Host Response:
                  </p>
                  <p className="text-sm text-gray-800">
                    {modification.hostResponse}
                  </p>
                </div>
              )}

              {/* Timestamp */}
              <div className="text-xs text-gray-500">
                Requested{" "}
                {format(
                  new Date(modification.createdAt),
                  "MMM d, yyyy 'at' h:mm a"
                )}
                {modification.respondedAt && (
                  <span>
                    {" • "}Responded{" "}
                    {format(
                      new Date(modification.respondedAt),
                      "MMM d, yyyy 'at' h:mm a"
                    )}
                  </span>
                )}
              </div>

              {/* Response Actions */}
              {canRespond && (
                <div className="flex space-x-2 pt-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-green-600 hover:text-green-700"
                        onClick={() => setRespondingTo(modification.id)}
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Approve Modification</DialogTitle>
                        <DialogDescription>
                          You&apos;re about to approve this modification
                          request. You can optionally add a response message.
                        </DialogDescription>
                      </DialogHeader>

                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="response">
                            Response Message (Optional)
                          </Label>
                          <Textarea
                            id="response"
                            placeholder="Add a message for the guest..."
                            value={responseText}
                            onChange={(e) => setResponseText(e.target.value)}
                          />
                        </div>
                      </div>

                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => setRespondingTo(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={() => handleRespond(modification.id, true)}
                          disabled={loading}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {loading ? "Approving..." : "Approve Request"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => setRespondingTo(modification.id)}
                      >
                        <X className="h-4 w-4 mr-2" />
                        Decline
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Decline Modification</DialogTitle>
                        <DialogDescription>
                          You&apos;re about to decline this modification
                          request. Please provide a reason for declining.
                        </DialogDescription>
                      </DialogHeader>

                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="decline-response">
                            Reason for Declining *
                          </Label>
                          <Textarea
                            id="decline-response"
                            placeholder="Please explain why you're declining this request..."
                            value={responseText}
                            onChange={(e) => setResponseText(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => setRespondingTo(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={() => handleRespond(modification.id, false)}
                          disabled={loading || !responseText.trim()}
                          variant="destructive"
                        >
                          {loading ? "Declining..." : "Decline Request"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
