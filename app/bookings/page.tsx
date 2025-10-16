import { BookingManagementDashboard } from "@/components/booking/booking-management-dashboard";

export default function BookingsPage() {
  // In a real app, you'd get this from authentication
  const userId = "user1";
  const userRole = "host"; // or 'guest' based on user type

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Booking Management</h1>
        <p className="text-gray-600 mt-2">
          Manage your{" "}
          {userRole === "host" ? "property bookings" : "reservations"} and
          handle modification requests
        </p>
      </div>

      <BookingManagementDashboard userId={userId} userRole={userRole} />
    </div>
  );
}
