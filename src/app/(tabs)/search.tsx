import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TextInput, FlatList, Pressable, Image, ScrollView, SafeAreaView, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAudio } from "../../context/AudioContext";
import { GENRES, Track, API_BASE_URL } from "../../data/tracks";
import { useLocalSearchParams } from "expo-router";

export default function SearchScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const { playTrack } = useAudio();

  // Handle incoming query parameters from routing redirect (e.g. clicking an artist in library)
  useEffect(() => {
    if (params.q) {
      setQuery(params.q);
    }
  }, [params.q]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const fetchSongs = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/search/songs?query=${encodeURIComponent(query)}`, {
          headers: {
            "cookie": "L=english"
          }
        });
        const data = await response.json();
        if (data.success && data.data.results) {
          const mappedTracks = data.data.results.map((item: any) => ({
            id: item.id,
            title: item.name,
            artist: item.artists?.primary?.map((a: any) => a.name).join(", ") || "Unknown Artist",
            album: item.album?.name || "",
            artwork: item.image && item.image.length > 0 
              ? item.image[item.image.length - 1].url 
              : "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400&q=80",
            url: item.downloadUrl && item.downloadUrl.length > 0 
              ? item.downloadUrl[item.downloadUrl.length - 1].url 
              : "",
            duration: item.duration || 0,
            explicit: item.explicitContent || false,
          }));

          // Helper to normalize title for comparison
          const normalizeTitle = (t: string) => {
            return t
              .toLowerCase()
              .replace(/\(explicit\s*version\)/gi, "")
              .replace(/\(clean\s*version\)/gi, "")
              .replace(/\(explicit\)/gi, "")
              .replace(/\(clean\)/gi, "")
              .replace(/- explicit/gi, "")
              .trim();
          };

          // Sort so explicit version of the same song title comes first
          const sortedTracks = [...mappedTracks].sort((a, b) => {
            const normA = normalizeTitle(a.title);
            const normB = normalizeTitle(b.title);
            if (normA === normB) {
              if (a.explicit && !b.explicit) return -1;
              if (!a.explicit && b.explicit) return 1;
            }
            return 0;
          });

          setResults(sortedTracks);
        } else {
          setResults([]);
        }
      } catch (error) {
        console.error("Failed to fetch search results:", error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(() => {
      fetchSongs();
    }, 500);

    return () => clearTimeout(timer);
  }, [query]);

  const handleClear = () => {
    setQuery("");
  };

  const renderSearchItem = ({ item }: { item: Track }) => (
    <Pressable style={styles.searchItem} onPress={() => playTrack(item, results)}>
      <Image source={{ uri: item.artwork }} style={styles.searchArtwork} />
      <View style={styles.searchTextContainer}>
        <View style={styles.titleRow}>
          {item.explicit && (
            <View style={styles.explicitBadge}>
              <Text style={styles.explicitText}>E</Text>
            </View>
          )}
          <Text style={styles.searchTitle} numberOfLines={1}>
            {item.title}
          </Text>
        </View>
        <Text style={styles.searchArtist} numberOfLines={1}>
          {item.artist}
        </Text>
      </View>
      <Ionicons name="play-sharp" size={20} color="#A7A7A7" style={styles.playIcon} />
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Search Input Header */}
        <View style={styles.searchBarContainer}>
          <Ionicons name="search-sharp" size={22} color="#A7A7A7" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="What do you want to listen to?"
            placeholderTextColor="#A7A7A7"
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable onPress={handleClear} style={styles.clearButton}>
              <Ionicons name="close-circle" size={20} color="#A7A7A7" />
            </Pressable>
          )}
        </View>

        {query.length === 0 ? (
          /* Browse All View */
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            <Text style={styles.sectionTitle}>Browse all</Text>
            <View style={styles.genreGrid}>
              {GENRES.map((genre) => (
                <Pressable
                  key={genre.id}
                  style={[styles.genreCard, { backgroundColor: genre.color }]}
                  onPress={() => setQuery(genre.title)}
                >
                  <Text style={styles.genreTitle}>{genre.title}</Text>
                  <Image source={{ uri: genre.image }} style={styles.genreImage} />
                </Pressable>
              ))}
            </View>
          </ScrollView>
        ) : loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#1DB954" />
          </View>
        ) : (
          /* Search Results List */
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            renderItem={renderSearchItem}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No results found for "{query}"</Text>
                <Text style={styles.emptySubtext}>
                  Make sure your words are spelled correctly, or use fewer keywords.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#000000"
  },
  container: {
    flex: 1,
    backgroundColor: "#000000",
    paddingHorizontal: 16
  },
  searchBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    height: 48,
    marginVertical: 12,
    paddingHorizontal: 12
  },
  searchIcon: {
    marginRight: 8
  },
  searchInput: {
    flex: 1,
    color: "#000000",
    fontSize: 15,
    fontWeight: "bold"
  },
  clearButton: {
    padding: 4
  },
  scrollContent: {
    paddingBottom: 120
  },
  listContent: {
    paddingBottom: 120
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    marginVertical: 12
  },
  genreGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  genreCard: {
    width: "48%",
    height: 100,
    borderRadius: 8,
    marginBottom: 16,
    padding: 12,
    position: "relative",
    overflow: "hidden"
  },
  genreTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    maxWidth: "70%"
  },
  genreImage: {
    width: 60,
    height: 60,
    borderRadius: 4,
    position: "absolute",
    bottom: -10,
    right: -10,
    transform: [{ rotate: "25deg" }]
  },
  searchItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "#212121"
  },
  searchArtwork: {
    width: 48,
    height: 48,
    borderRadius: 4,
    marginRight: 12
  },
  searchTextContainer: {
    flex: 1,
    justifyContent: "center"
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },
  explicitBadge: {
    backgroundColor: "#A7A7A7",
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginRight: 6,
    justifyContent: "center",
    alignItems: "center"
  },
  explicitText: {
    color: "#121212",
    fontSize: 9,
    fontWeight: "bold",
    lineHeight: 11
  },
  searchTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
    flex: 1
  },
  searchArtist: {
    color: "#A7A7A7",
    fontSize: 12,
    marginTop: 2
  },
  playIcon: {
    paddingHorizontal: 8
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 60,
    paddingHorizontal: 20
  },
  emptyText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 8
  },
  emptySubtext: {
    color: "#A7A7A7",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 100
  }
});
