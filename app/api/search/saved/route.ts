import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import {
  validateSaveSearchRequest,
  validateUpdateSearchRequest,
} from "@/lib/search-validation";
import { SavedSearch } from "@/types/search";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

// Get all saved searches for the authenticated user
export async function GET(request: NextRequest) {
  try {
    // Get user from request headers (assuming auth middleware sets this)
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // Extract user from JWT token
    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid authentication" },
        { status: 401 }
      );
    }

    // Get saved searches
    const { data: savedSearches, error } = await supabase
      .from("saved_searches")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching saved searches:", error);
      return NextResponse.json(
        { error: "Failed to fetch saved searches" },
        { status: 500 }
      );
    }

    return NextResponse.json(savedSearches || []);
  } catch (error) {
    console.error("Saved searches GET API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Create a new saved search
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request
    const validation = validateSaveSearchRequest(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Invalid request parameters",
          details: validation.error.errors,
        },
        { status: 400 }
      );
    }

    // Get user from request headers
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid authentication" },
        { status: 401 }
      );
    }

    const { name, filters } = validation.data;

    // Check if user already has a saved search with this name
    const { data: existingSearch } = await supabase
      .from("saved_searches")
      .select("id")
      .eq("user_id", user.id)
      .eq("name", name)
      .single();

    if (existingSearch) {
      return NextResponse.json(
        { error: "A saved search with this name already exists" },
        { status: 409 }
      );
    }

    // Create saved search
    const { data: savedSearch, error } = await supabase
      .from("saved_searches")
      .insert({
        user_id: user.id,
        name,
        filters,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating saved search:", error);
      return NextResponse.json(
        { error: "Failed to create saved search" },
        { status: 500 }
      );
    }

    return NextResponse.json(savedSearch, { status: 201 });
  } catch (error) {
    console.error("Saved searches POST API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Update a saved search
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request
    const validation = validateUpdateSearchRequest(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Invalid request parameters",
          details: validation.error.errors,
        },
        { status: 400 }
      );
    }

    // Get user from request headers
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid authentication" },
        { status: 401 }
      );
    }

    const { id, name, filters } = validation.data;

    // Check if saved search exists and belongs to user
    const { data: existingSearch, error: fetchError } = await supabase
      .from("saved_searches")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existingSearch) {
      return NextResponse.json(
        { error: "Saved search not found" },
        { status: 404 }
      );
    }

    // Check if new name conflicts with another saved search
    if (name && name !== existingSearch.name) {
      const { data: nameConflict } = await supabase
        .from("saved_searches")
        .select("id")
        .eq("user_id", user.id)
        .eq("name", name)
        .neq("id", id)
        .single();

      if (nameConflict) {
        return NextResponse.json(
          { error: "A saved search with this name already exists" },
          { status: 409 }
        );
      }
    }

    // Update saved search
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (name) {
      updateData.name = name;
    }
    if (filters) {
      updateData.filters = filters;
    }

    const { data: updatedSearch, error } = await supabase
      .from("saved_searches")
      .update(updateData)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      console.error("Error updating saved search:", error);
      return NextResponse.json(
        { error: "Failed to update saved search" },
        { status: 500 }
      );
    }

    return NextResponse.json(updatedSearch);
  } catch (error) {
    console.error("Saved searches PUT API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Delete a saved search
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Missing required parameter: id" },
        { status: 400 }
      );
    }

    // Get user from request headers
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid authentication" },
        { status: 401 }
      );
    }

    // Check if saved search exists and belongs to user
    const { data: existingSearch, error: fetchError } = await supabase
      .from("saved_searches")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existingSearch) {
      return NextResponse.json(
        { error: "Saved search not found" },
        { status: 404 }
      );
    }

    // Delete saved search
    const { error } = await supabase
      .from("saved_searches")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error deleting saved search:", error);
      return NextResponse.json(
        { error: "Failed to delete saved search" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Saved searches DELETE API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
