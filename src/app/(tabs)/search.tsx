import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TextInput, FlatList, Pressable, Image, ScrollView, SafeAreaView, ActivityIndicator, Modal, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAudio } from "../../context/AudioContext";
import { GENRES, Track, API_BASE_URL } from "../../data/tracks";
import { useLocalSearchParams } from "expo-router";

export default function SearchScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const { playTrack, playlists, addTrackToPlaylist, createPlaylist, toggleLike, isLiked } = useAudio();

  // Track Options states
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [playlistSelectorVisible, setPlaylistSelectorVisible] = useState(false);
  const [createPlaylistVisible, setCreatePlaylistVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");

  const handleOpenOptions = (track: Track) => {
    setSelectedTrack(track);
    setOptionsVisible(true);
    setPlaylistSelectorVisible(false);
    setCreatePlaylistVisible(false);
    setNewPlaylistName("");
  };

  const handleAddToPlaylistAction = () => {
    setPlaylistSelectorVisible(true);
  };

  const handleSelectPlaylist = (playlistId: string) => {
    if (selectedTrack) {
      addTrackToPlaylist(playlistId, selectedTrack);
      setOptionsVisible(false);
      Alert.alert("Success", `Added "${selectedTrack.title}" to playlist!`);
    }
  };

  const handleCreateAndAddPlaylist = async () => {
    if (newPlaylistName.trim() && selectedTrack) {
      const newId = await createPlaylist(newPlaylistName.trim());
      addTrackToPlaylist(newId, selectedTrack);
      setOptionsVisible(false);
      Alert.alert("Success", `Created playlist and added "${selectedTrack.title}"!`);
    }
  };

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
      <View style={styles.searchActions}>
        <Pressable style={styles.moreButton} onPress={() => handleOpenOptions(item)}>
          <Ionicons name="ellipsis-vertical" size={20} color="#A7A7A7" />
        </Pressable>
        <Ionicons name="play-sharp" size={20} color="#A7A7A7" style={styles.playIcon} />
      </View>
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

        {/* Song Options Bottom Modal */}
        <Modal
          visible={optionsVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setOptionsVisible(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setOptionsVisible(false)}>
            <View style={styles.optionsSheet} onStartShouldSetResponder={() => true}>
              {/* Header Details */}
              {selectedTrack && (
                <>
                  <View style={styles.optionsHeader}>
                    <Image source={{ uri: selectedTrack.artwork }} style={styles.optionsArtwork} />
                    <View style={styles.optionsMeta}>
                      <Text style={styles.optionsTitle} numberOfLines={1}>{selectedTrack.title}</Text>
                      <Text style={styles.optionsArtist} numberOfLines={1}>{selectedTrack.artist}</Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {!playlistSelectorVisible && !createPlaylistVisible && (
                    <View style={styles.optionsList}>
                      <Pressable style={styles.optionItem} onPress={handleAddToPlaylistAction}>
                        <Ionicons name="add-circle-outline" size={24} color="#FFFFFF" style={styles.optionIcon} />
                        <Text style={styles.optionLabel}>Add to Playlist</Text>
                      </Pressable>

                      <Pressable 
                        style={styles.optionItem} 
                        onPress={() => {
                          toggleLike(selectedTrack);
                          setOptionsVisible(false);
                          Alert.alert("Success", isLiked(selectedTrack.id) ? "Removed from Liked Songs" : "Added to Liked Songs");
                        }}
                      >
                        <Ionicons 
                          name={isLiked(selectedTrack.id) ? "heart" : "heart-outline"} 
                          size={24} 
                          color={isLiked(selectedTrack.id) ? "#1DB954" : "#FFFFFF"} 
                          style={styles.optionIcon} 
                        />
                        <Text style={[styles.optionLabel, isLiked(selectedTrack.id) && { color: "#1DB954" }]}>
                          {isLiked(selectedTrack.id) ? "Liked" : "Like Song"}
                        </Text>
                      </Pressable>
                    </View>
                  )}

                  {playlistSelectorVisible && !createPlaylistVisible && (
                    <View style={styles.optionsList}>
                      <View style={styles.selectorHeader}>
                        <Pressable onPress={() => setPlaylistSelectorVisible(false)} style={styles.selectorBack}>
                          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
                          <Text style={styles.selectorBackText}>Back</Text>
                        </Pressable>
                        <Text style={styles.selectorTitle}>Select Playlist</Text>
                      </View>

                      {/* Create playlist option inside selector */}
                      <Pressable style={styles.optionItem} onPress={() => setCreatePlaylistVisible(true)}>
                        <Ionicons name="add" size={24} color="#1DB954" style={styles.optionIcon} />
                        <Text style={[styles.optionLabel, { color: "#1DB954", fontWeight: "bold" }]}>Create New Playlist</Text>
                      </Pressable>

                      <ScrollView style={styles.playlistsScroll} contentContainerStyle={{ paddingBottom: 20 }}>
                        {playlists
                          .filter((p) => p.id !== "p-liked")
                          .map((playlist) => (
                            <Pressable 
                              key={playlist.id} 
                              style={styles.playlistSelectItem}
                              onPress={() => handleSelectPlaylist(playlist.id)}
                            >
                              <Ionicons name="musical-notes-outline" size={20} color="#A7A7A7" style={{ marginRight: 12 }} />
                              <Text style={styles.playlistSelectName}>{playlist.name}</Text>
                            </Pressable>
                          ))}
                        {playlists.filter((p) => p.id !== "p-liked").length === 0 && (
                          <Text style={styles.noPlaylistsText}>No playlists created yet.</Text>
                        )}
                      </ScrollView>
                    </View>
                  )}

                  {createPlaylistVisible && (
                    <View style={styles.optionsList}>
                      <Text style={styles.selectorTitle}>New Playlist</Text>
                      <TextInput
                        style={styles.playlistInput}
                        placeholder="Enter playlist title..."
                        placeholderTextColor="#A7A7A7"
                        value={newPlaylistName}
                        onChangeText={setNewPlaylistName}
                        autoFocus={true}
                        maxLength={30}
                      />
                      <View style={styles.playlistInputButtons}>
                        <Pressable 
                          style={[styles.modalBtn, styles.modalBtnCancel]} 
                          onPress={() => setCreatePlaylistVisible(false)}
                        >
                          <Text style={styles.modalBtnCancelText}>Cancel</Text>
                        </Pressable>
                        <Pressable 
                          style={[styles.modalBtn, styles.modalBtnCreate]} 
                          onPress={handleCreateAndAddPlaylist}
                        >
                          <Text style={styles.modalBtnCreateText}>Create</Text>
                        </Pressable>
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>
          </Pressable>
        </Modal>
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
  },
  searchActions: {
    flexDirection: "row",
    alignItems: "center"
  },
  moreButton: {
    padding: 8
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "flex-end"
  },
  optionsSheet: {
    backgroundColor: "#121212",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    minHeight: 320,
    borderWidth: 1,
    borderColor: "#282828"
  },
  optionsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8
  },
  optionsArtwork: {
    width: 56,
    height: 56,
    borderRadius: 4,
    marginRight: 16
  },
  optionsMeta: {
    flex: 1
  },
  optionsTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold"
  },
  optionsArtist: {
    color: "#A7A7A7",
    fontSize: 13,
    marginTop: 2
  },
  divider: {
    height: 1,
    backgroundColor: "#282828",
    marginVertical: 12
  },
  optionsList: {
    marginTop: 4
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12
  },
  optionIcon: {
    marginRight: 16
  },
  optionLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600"
  },
  selectorHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12
  },
  selectorBack: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 12
  },
  selectorBackText: {
    color: "#FFFFFF",
    fontSize: 14,
    marginLeft: 6
  },
  selectorTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    flex: 1,
    textAlign: "center",
    marginRight: 40
  },
  playlistsScroll: {
    maxHeight: 180,
    marginTop: 8
  },
  playlistSelectItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#1a1a1a"
  },
  playlistSelectName: {
    color: "#FFFFFF",
    fontSize: 14
  },
  noPlaylistsText: {
    color: "#A7A7A7",
    textAlign: "center",
    marginTop: 20,
    fontSize: 13
  },
  playlistInput: {
    backgroundColor: "#1a1a1a",
    color: "#FFFFFF",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#282828"
  },
  playlistInputButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8
  },
  modalBtn: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 6
  },
  modalBtnCancel: {
    backgroundColor: "#282828"
  },
  modalBtnCancelText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold"
  },
  modalBtnCreate: {
    backgroundColor: "#1DB954"
  },
  modalBtnCreateText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "bold"
  }
});
