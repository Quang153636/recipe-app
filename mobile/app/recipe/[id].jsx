import { View, Text, Alert, ScrollView, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { useUser } from "@clerk/clerk-expo";
import { API_URL } from "../../constants/api";
import { MealAPI } from "../../services/mealAPI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Image } from "expo-image";

import { recipeDetailStyles } from "../../assets/styles/recipe-detail.styles";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "../../constants/colors";

import { Ionicons } from "@expo/vector-icons";
import YoutubePlayer from "react-native-youtube-iframe";

const RecipeDetailScreen = () => {
    const { id: recipeId } = useLocalSearchParams();
    const router = useRouter();

    const [recipe, setRecipe] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isSaved, setIsSaved] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [playing, setPlaying] = useState(false);

    const { user } = useUser();
    const userId = user?.id;

    useEffect(() => {
        const checkIfSaved = async () => {
            try {
                if (!userId) return;
                const response = await fetch(`${API_URL}/favorites/${userId}`);
                const favorites = await response.json();
                const isRecipeSaved = favorites.some(
                    (fav) => fav.recipeId === parseInt(recipeId)
                );
                setIsSaved(isRecipeSaved);
            } catch (error) {
                console.error("Error checking if recipe is saved:", error);
            }
        };

        const loadRecipeDetail = async () => {
            setLoading(true);
            try {
                const mealData = await MealAPI.getMealById(recipeId);
                if (mealData) {
                    const transformedRecipe = MealAPI.transformMealData(mealData);
                    setRecipe({
                        ...transformedRecipe,
                        youtubeUrl: mealData.strYoutube || null,
                    });
                }
            } catch (error) {
                console.error("Error loading recipe detail:", error);
            } finally {
                setLoading(false);
            }
        };

        checkIfSaved();
        loadRecipeDetail();
    }, [recipeId, userId]);

    /* ================= YOUTUBE ================= */

    const getYoutubeVideoId = (url) => {
        if (!url) return null;

        let videoId = "";
        if (url.includes("youtu.be/")) {
            videoId = url.split("youtu.be/")[1];
        } else if (url.includes("v=")) {
            videoId = url.split("v=")[1];
        }
        return videoId ? videoId.split("&")[0] : null;
    };

    const onStateChange = useCallback((state) => {
        if (state === "ended") setPlaying(false);
    }, []);

    /* ================= FAVORITES ================= */

    const handleToggleSave = async () => {
        if (!userId || !recipe) return;

        setIsSaving(true);
        try {
            if (isSaved) {
                const response = await fetch(
                    `${API_URL}/favorites/${userId}/${recipeId}`,
                    { method: "DELETE" }
                );
                if (!response.ok) throw new Error();
                setIsSaved(false);
            } else {
                const response = await fetch(`${API_URL}/favorites`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        userId,
                        recipeId: parseInt(recipeId),
                        title: recipe.title,
                        image: recipe.image,
                        cookTime: recipe.cookTime,
                        servings: recipe.servings,
                    }),
                });
                if (!response.ok) throw new Error();
                setIsSaved(true);
            }
        } catch (error) {
            Alert.alert("Error", "Something went wrong. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) return <LoadingSpinner message="Loading recipe details..." />;

    const videoId = getYoutubeVideoId(recipe?.youtubeUrl);

    return (
        <View style={recipeDetailStyles.container}>
            <ScrollView>
                {/* ================= HEADER ================= */}
                <View style={recipeDetailStyles.headerContainer}>
                    <Image
                        source={{ uri: recipe.image }}
                        style={recipeDetailStyles.headerImage}
                        contentFit="cover"
                    />

                    <LinearGradient
                        colors={["transparent", "rgba(0,0,0,0.6)", "rgba(0,0,0,0.9)"]}
                        style={recipeDetailStyles.gradientOverlay}
                    />

                    <View style={recipeDetailStyles.floatingButtons}>
                        <TouchableOpacity
                            style={recipeDetailStyles.floatingButton}
                            onPress={() => router.back()}
                        >
                            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                recipeDetailStyles.floatingButton,
                                { backgroundColor: isSaving ? COLORS.gray : COLORS.primary },
                            ]}
                            onPress={handleToggleSave}
                            disabled={isSaving}
                        >
                            <Ionicons
                                name={
                                    isSaving
                                        ? "hourglass"
                                        : isSaved
                                            ? "bookmark"
                                            : "bookmark-outline"
                                }
                                size={24}
                                color={COLORS.white}
                            />
                        </TouchableOpacity>
                    </View>

                    <View style={recipeDetailStyles.titleSection}>
                        <View style={recipeDetailStyles.categoryBadge}>
                            <Text style={recipeDetailStyles.categoryText}>
                                {recipe.category}
                            </Text>
                        </View>
                        <Text style={recipeDetailStyles.recipeTitle}>
                            {recipe.title}
                        </Text>
                    </View>
                </View>

                {/* ================= CONTENT ================= */}
                <View style={recipeDetailStyles.contentSection}>
                    {/* VIDEO */}
                    {videoId && (
                        <View style={recipeDetailStyles.sectionContainer}>
                            <View style={recipeDetailStyles.sectionTitleRow}>
                                <LinearGradient
                                    colors={["#FF0000", "#CC0000"]}
                                    style={recipeDetailStyles.sectionIcon}
                                >
                                    <Ionicons name="play" size={16} color={COLORS.white} />
                                </LinearGradient>
                                <Text style={recipeDetailStyles.sectionTitle}>
                                    Video Tutorial
                                </Text>
                            </View>

                            <View style={recipeDetailStyles.videoCard}>
                                <YoutubePlayer
                                    height={220}
                                    play={playing}
                                    videoId={videoId}
                                    onChangeState={onStateChange}
                                />
                            </View>
                        </View>
                    )}

                    {/* ================= INGREDIENTS ================= */}
                    <View style={recipeDetailStyles.sectionContainer}>
                        <View style={recipeDetailStyles.sectionTitleRow}>
                            <LinearGradient
                                colors={[COLORS.primary, COLORS.primary + "80"]}
                                style={recipeDetailStyles.sectionIcon}
                            >
                                <Ionicons name="list" size={16} color={COLORS.white} />
                            </LinearGradient>
                            <Text style={recipeDetailStyles.sectionTitle}>Ingredients</Text>
                            <View style={recipeDetailStyles.countBadge}>
                                <Text style={recipeDetailStyles.countText}>{recipe.ingredients.length}</Text>
                            </View>
                        </View>

                        <View style={recipeDetailStyles.ingredientsGrid}>
                            {recipe.ingredients.map((ingredient, index) => (
                                <View key={index} style={recipeDetailStyles.ingredientCard}>
                                    <View style={recipeDetailStyles.ingredientNumber}>
                                        <Text style={recipeDetailStyles.ingredientNumberText}>{index + 1}</Text>
                                    </View>
                                    <Text style={recipeDetailStyles.ingredientText}>{ingredient}</Text>
                                    <View style={recipeDetailStyles.ingredientCheck}>
                                        <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.textLight} />
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* ================= INSTRUCTIONS (GIỮ NGUYÊN) ================= */}
                    <View style={recipeDetailStyles.sectionContainer}>
                        <View style={recipeDetailStyles.sectionTitleRow}>
                            <LinearGradient
                                colors={["#9C27B0", "#673AB7"]}
                                style={recipeDetailStyles.sectionIcon}
                            >
                                <Ionicons name="book" size={16} color={COLORS.white} />
                            </LinearGradient>
                            <Text style={recipeDetailStyles.sectionTitle}>
                                Instructions
                            </Text>
                        </View>

                        <View style={recipeDetailStyles.instructionsContainer}>
                            {recipe.instructions.map((instruction, index) => (
                                <View key={index} style={recipeDetailStyles.instructionCard}>
                                    <LinearGradient
                                        colors={[COLORS.primary, COLORS.primary + "CC"]}
                                        style={recipeDetailStyles.stepIndicator}
                                    >
                                        <Text style={recipeDetailStyles.stepNumber}>
                                            {index + 1}
                                        </Text>
                                    </LinearGradient>
                                    <View style={recipeDetailStyles.instructionContent}>
                                        <Text style={recipeDetailStyles.instructionText}>
                                            {instruction}
                                        </Text>
                                        <View style={recipeDetailStyles.instructionFooter}>
                                            <Text style={recipeDetailStyles.stepLabel}>
                                                Step {index + 1}
                                            </Text>
                                            <TouchableOpacity
                                                style={recipeDetailStyles.completeButton}
                                            >
                                                <Ionicons
                                                    name="checkmark"
                                                    size={16}
                                                    color={COLORS.primary}
                                                />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* ================= FAVORITES BUTTON (GIỮ NGUYÊN TEXT) ================= */}
                    <TouchableOpacity
                        style={recipeDetailStyles.primaryButton}
                        onPress={handleToggleSave}
                        disabled={isSaving}
                    >
                        <LinearGradient
                            colors={[COLORS.primary, COLORS.primary + "CC"]}
                            style={recipeDetailStyles.buttonGradient}
                        >
                            <Ionicons name="heart" size={20} color={COLORS.white} />
                            <Text style={recipeDetailStyles.buttonText}>
                                {isSaved ? "Remove from Favorites" : "Add to Favorites"}
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </View>
    );
};

export default RecipeDetailScreen;
