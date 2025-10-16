import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

// Get all favorites for the authenticated user
export async function GET(request: NextRequest) {
  try {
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

    // Get favorites with property details
    const { data: favorites, error } = await supabase
      .from("user_favorites")
      .select(
        `
        id,
        property_id,
        created_at,
        property:properties(
          *,
          host:profiles!properties_host_id_fkey(
            id,
            full_name,
            avatar_url,
            bio
          )
        )
      `
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching favorites:", error);
      return NextResponse.json(
        { error: "Failed to fetch favorites" },
        { status: 500 }
      );
    }

    // Enhance properties with ratings
    const enhancedFavorites = await Promise.all(
      (favorites || []).map(async (favorite) => {
        if (!favorite.property) {
          return favorite;
        }

        // Get average rating and review count
        const { data: reviews } = await supabase
          .from("reviews")
          .select("rating")
          .eq(
            "property_id",
            (favorite.property as unknown as { id: string }).id
          )
          .eq("review_type", "guest_to_host");

        const ratings = reviews || [];
        const averageRating =
          ratings.length > 0
            ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
            : null;

        return {
          ...favorite,
          property: {
            ...favorite.property,
            average_rating: averageRating,
            review_count: ratings.length,
          },
        };
      })
    );

    return NextResponse.json(enhancedFavorites);
  } catch (error) {
    console.error("Favorites GET API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Add a property to favorites
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { propertyId } = body;

    if (!propertyId) {
      return NextResponse.json(
        { error: "Missing required parameter: propertyId" },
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

    // Check if property exists and is active
    const { data: property, error: propertyError } = await supabase
      .from("properties")
      .select("id, is_active")
      .eq("id", propertyId)
      .single();

    if (propertyError || !property) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    if (!property.is_active) {
      return NextResponse.json(
        { error: "Property is not available" },
        { status: 400 }
      );
    }

    // Check if already favorited
    const { data: existingFavorite } = await supabase
      .from("user_favorites")
      .select("id")
      .eq("user_id", user.id)
      .eq("property_id", propertyId)
      .single();

    if (existingFavorite) {
      return NextResponse.json(
        { error: "Property is already in favorites" },
        { status: 409 }
      );
    }

    // Add to favorites
    const { data: favorite, error } = await supabase
      .from("user_favorites")
      .insert({
        user_id: user.id,
        property_id: propertyId,
      })
      .select()
      .single();

    if (error) {
      console.error("Error adding to favorites:", error);
      return NextResponse.json(
        { error: "Failed to add to favorites" },
        { status: 500 }
      );
    }

    return NextResponse.json(favorite, { status: 201 });
  } catch (error) {
    console.error("Favorites POST API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Remove a property from favorites
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("propertyId");

    if (!propertyId) {
      return NextResponse.json(
        { error: "Missing required parameter: propertyId" },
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

    // Check if favorite exists
    const { data: existingFavorite, error: fetchError } = await supabase
      .from("user_favorites")
      .select("id")
      .eq("user_id", user.id)
      .eq("property_id", propertyId)
      .single();

    if (fetchError || !existingFavorite) {
      return NextResponse.json(
        { error: "Favorite not found" },
        { status: 404 }
      );
    }

    // Remove from favorites
    const { error } = await supabase
      .from("user_favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("property_id", propertyId);

    if (error) {
      console.error("Error removing from favorites:", error);
      return NextResponse.json(
        { error: "Failed to remove from favorites" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Favorites DELETE API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
