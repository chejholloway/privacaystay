// API endpoint to generate smart notifications

import { NextRequest, NextResponse } from "next/server";
import { SmartNotificationGenerator } from "@/lib/smart-notification-generator";
import { supabase } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    // For now, we'll use a simple approach - in production you'd want proper auth
    const body = await request.json();
    const userId = body.userId;

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    // Check if user is a host
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_host")
      .eq("id", userId)
      .single();

    if (!profile?.is_host) {
      return NextResponse.json(
        { error: "Only hosts can generate notifications" },
        { status: 403 }
      );
    }

    // Generate smart notifications for the user
    await SmartNotificationGenerator.generateNotifications(userId);

    return NextResponse.json({
      success: true,
      message: "Smart notifications generated successfully",
    });
  } catch (error) {
    console.error("Error generating notifications:", error);
    return NextResponse.json(
      { error: "Failed to generate notifications" },
      { status: 500 }
    );
  }
}

// Admin endpoint to generate notifications for all hosts
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const userId = body.userId;

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    // Check if user is an admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", userId)
      .single();

    if (!profile?.is_admin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    // Generate notifications for all hosts
    await SmartNotificationGenerator.scheduleNotifications();

    return NextResponse.json({
      success: true,
      message: "Smart notifications generated for all hosts",
    });
  } catch (error) {
    console.error("Error generating notifications for all hosts:", error);
    return NextResponse.json(
      { error: "Failed to generate notifications for all hosts" },
      { status: 500 }
    );
  }
}
