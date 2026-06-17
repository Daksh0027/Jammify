import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, Image, FlatList, Modal, TextInput, SafeAreaView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAudio } from "../../context/AudioContext";
import { Track } from "../../data/tracks";
import { useAuth, useUser } from "@clerk/expo";
import { router } from "expo-router";
import MiniPlayer from "../../components/MiniPlayer";

export default function LibraryScreen() {
  const { playlists, playTrack, createPlaylist, followedArtists, likedTracks, removeTrackFromPlaylist } = useAudio();
  const [activeTab, setActiveTab] = useState<"playlists" | "artists" | "albums">("playlists");
  const [modalVisible, setModalVisible] = useState(false);
  const [playlistName, setPlaylistName] = useState("");
  const [activeDetail, setActiveDetail] = useState<{ id: string; type: "playlist" | "album" } | null>(null);
  const { signOut } = useAuth();
  const { user } = useUser();

  const userInitial = (
    user?.firstName?.[0] || 
    user?.primaryEmailAddress?.emailAddress?.[0] || 
    "U"
  ).toUpperCase();

  // Group liked tracks by album for the Albums tab dynamically
  const albums = React.useMemo(() => {
    const albumMap: Record<string, { name: string; artist: string; artwork: string; tracks: Track[] }> = {};
    likedTracks.forEach((track) => {
      if (!track.album) return;
      if (!albumMap[track.album]) {
        albumMap[track.album] = {
          name: track.album,
          artist: track.artist,
          artwork: track.artwork || "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=200&q=80",
          tracks: []
        };
      }
      albumMap[track.album].tracks.push(track);
    });
    return Object.values(albumMap);
  }, [likedTracks]);

  // Derived state to keep the open detail modal fully reactive to deletions/likes
  const activeDetailData = React.useMemo(() => {
    if (!activeDetail) return null;
    if (activeDetail.type === "playlist") {
      const pl = playlists.find((p) => p.id === activeDetail.id);
      return pl ? { id: pl.id, name: pl.name, tracks: pl.tracks, type: "playlist" as const } : null;
    } else {
      const alb = albums.find((a) => a.name === activeDetail.id);
      return alb ? { name: alb.name, tracks: alb.tracks, type: "album" as const } : null;
    }
  }, [activeDetail, playlists, albums]);

  const handleCreatePlaylist = () => {
    if (playlistName.trim()) {
      createPlaylist(playlistName.trim());
      setPlaylistName("");
      setModalVisible(false);
    }
  };

  const renderArtistItem = ({ item }: { item: any }) => {
    const imageUri =
      item.metadata?.image ||
      item.metadata?.artwork ||
      "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=200&q=80";
    return (
      <Pressable
        style={styles.artistRow}
        onPress={() => {
          router.push({
            pathname: "/search",
            params: { q: item.name }
          });
        }}
      >
        <Image source={{ uri: imageUri }} style={styles.artistAvatar} />
        <View style={styles.playlistTextContainer}>
          <Text style={styles.playlistName}>{item.name}</Text>
          <Text style={styles.playlistSub}>Artist</Text>
        </View>
      </Pressable>
    );
  };

  const renderPlaylistArtwork = (tracks: Track[], size: "small" | "large") => {
    const songCount = tracks.length;
    const isLarge = size === "large";
    const containerStyle = isLarge ? styles.detailHeroArtwork : styles.playlistArtwork;
    const iconSize = isLarge ? 64 : 28;

    if (songCount >= 4) {
      return (
        <View style={[containerStyle, styles.collageContainer]}>
          <View style={styles.collageRow}>
            <Image source={{ uri: tracks[0].artwork }} style={styles.collageImage} />
            <Image source={{ uri: tracks[1].artwork }} style={styles.collageImage} />
          </View>
          <View style={styles.collageRow}>
            <Image source={{ uri: tracks[2].artwork }} style={styles.collageImage} />
            <Image source={{ uri: tracks[3].artwork }} style={styles.collageImage} />
          </View>
        </View>
      );
    } else if (songCount > 0) {
      return <Image source={{ uri: tracks[0].artwork }} style={containerStyle} />;
    } else {
      return (
        <View style={isLarge ? styles.detailHeroArtworkBg : styles.playlistArtworkBg}>
          <Ionicons name="musical-notes-sharp" size={iconSize} color="#A7A7A7" />
        </View>
      );
    }
  };

  const renderPlaylistItem = ({ item }: { item: typeof playlists[0] }) => {
    const isLikedPlaylist = item.id === "p-liked";
    const songCount = item.tracks.length;

    return (
      <Pressable style={styles.playlistRow} onPress={() => setActiveDetail({ id: item.id, type: "playlist" })}>
        {isLikedPlaylist ? (
          <LinearGradient colors={["#450eec", "#7c59ec"]} style={styles.likedArtwork}>
            <Ionicons name="heart" size={28} color="#FFFFFF" />
          </LinearGradient>
        ) : (
          renderPlaylistArtwork(item.tracks, "small")
        )}
        <View style={styles.playlistTextContainer}>
          <Text style={styles.playlistName}>{item.name}</Text>
          <Text style={styles.playlistSub}>
            Playlist • {songCount} {songCount === 1 ? "song" : "songs"}
          </Text>
        </View>
      </Pressable>
    );
  };

  const renderAlbumItem = ({ item }: { item: any }) => {
    const songCount = item.tracks.length;
    return (
      <Pressable style={styles.playlistRow} onPress={() => setActiveDetail({ id: item.name, type: "album" })}>
        <Image source={{ uri: item.artwork }} style={styles.playlistArtwork} />
        <View style={styles.playlistTextContainer}>
          <Text style={styles.playlistName}>{item.name}</Text>
          <Text style={styles.playlistSub}>
            Album • {item.artist} • {songCount} {songCount === 1 ? "song" : "songs"}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.profileRow}>
            <View style={styles.profilePic}>
              <Text style={styles.profilePicText}>{userInitial}</Text>
            </View>
            <Text style={styles.headerTitle}>Your Library</Text>
          </View>
          <View style={styles.headerRightButtons}>
            <Pressable style={styles.signOutButton} onPress={() => signOut()}>
              <Ionicons name="log-out-outline" size={24} color="#A7A7A7" />
            </Pressable>
            <Pressable style={styles.addButton} onPress={() => setModalVisible(true)}>
              <Ionicons name="add" size={28} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={styles.tabRow}>
          <Pressable
            style={[styles.tabButton, activeTab === "playlists" && styles.tabButtonActive]}
            onPress={() => setActiveTab("playlists")}
          >
            <Text style={[styles.tabText, activeTab === "playlists" && styles.tabTextActive]}>
              Playlists
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabButton, activeTab === "artists" && styles.tabButtonActive]}
            onPress={() => setActiveTab("artists")}
          >
            <Text style={[styles.tabText, activeTab === "artists" && styles.tabTextActive]}>
              Artists
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabButton, activeTab === "albums" && styles.tabButtonActive]}
            onPress={() => setActiveTab("albums")}
          >
            <Text style={[styles.tabText, activeTab === "albums" && styles.tabTextActive]}>
              Albums
            </Text>
          </Pressable>
        </View>

        {activeTab === "playlists" ? (
          /* Playlists List */
          <FlatList
            data={playlists}
            keyExtractor={(item) => item.id}
            renderItem={renderPlaylistItem}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Create your first playlist</Text>
                <Text style={styles.emptySubtext}>Tap the + icon in the top right to get started.</Text>
              </View>
            }
          />
        ) : activeTab === "artists" ? (
          /* Artists List */
          <FlatList
            data={followedArtists}
            keyExtractor={(item) => item.id}
            renderItem={renderArtistItem}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="people-outline" size={64} color="#282828" />
                <Text style={styles.emptyText}>No followed artists yet</Text>
                <Text style={styles.emptySubtext}>
                  Find and follow artists on their song details to see them here!
                </Text>
              </View>
            }
          />
        ) : (
          /* Albums List */
          <FlatList
            data={albums}
            keyExtractor={(item) => item.name}
            renderItem={renderAlbumItem}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="albums-outline" size={64} color="#282828" />
                <Text style={styles.emptyText}>No albums saved yet</Text>
                <Text style={styles.emptySubtext}>
                  Like songs from Search or Home to build your albums list.
                </Text>
              </View>
            }
          />
        )}

        {/* Create Playlist Modal */}
        <Modal
          visible={modalVisible}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setModalVisible(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
            <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
              <Text style={styles.modalTitle}>Give your playlist a name</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="My Playlist #1"
                placeholderTextColor="#A7A7A7"
                value={playlistName}
                onChangeText={setPlaylistName}
                autoFocus={true}
                maxLength={30}
              />
              <View style={styles.modalButtons}>
                <Pressable
                  style={[styles.modalBtn, styles.modalBtnCancel]}
                  onPress={() => {
                    setPlaylistName("");
                    setModalVisible(false);
                  }}
                >
                  <Text style={styles.modalBtnCancelText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.modalBtn, styles.modalBtnCreate]}
                  onPress={handleCreatePlaylist}
                >
                  <Text style={styles.modalBtnCreateText}>Create</Text>
                </Pressable>
              </View>
            </View>
          </Pressable>
        </Modal>

        {/* Collection Detail Modal (Playlists & Albums) */}
        <Modal
          visible={activeDetailData !== null}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setActiveDetail(null)}
        >
          {activeDetailData && (
            <SafeAreaView style={styles.detailModalContainer}>
              {/* Header */}
              <View style={styles.detailHeader}>
                <Pressable style={styles.backButton} onPress={() => setActiveDetail(null)}>
                  <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
                </Pressable>
                <Text style={styles.detailHeaderTitle} numberOfLines={1}>
                  {activeDetailData.name}
                </Text>
                <View style={{ width: 28 }} />
              </View>

              {/* Album/Playlist Hero Details */}
              <View style={styles.detailHero}>
                {activeDetailData.type === "playlist" && activeDetailData.id === "p-liked" ? (
                  <LinearGradient colors={["#450eec", "#7c59ec"]} style={styles.detailHeroArtworkBg}>
                    <Ionicons name="heart" size={64} color="#FFFFFF" />
                  </LinearGradient>
                ) : activeDetailData.type === "playlist" ? (
                  renderPlaylistArtwork(activeDetailData.tracks, "large")
                ) : (
                  <Image
                    source={{
                      uri: activeDetailData.tracks[0]?.artwork || 
                           "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400&q=80"
                    }}
                    style={styles.detailHeroArtwork}
                  />
                )}
                <Text style={styles.detailHeroTitle}>{activeDetailData.name}</Text>
                <Text style={styles.detailHeroSub}>
                  {activeDetailData.type === "playlist" ? "PLAYLIST" : "ALBUM"} • {activeDetailData.tracks.length} {activeDetailData.tracks.length === 1 ? "song" : "songs"}
                </Text>

                {activeDetailData.tracks.length > 0 && (
                  <Pressable
                    style={styles.playAllButton}
                    onPress={() => playTrack(activeDetailData.tracks[0], activeDetailData.tracks)}
                  >
                    <Ionicons name="play" size={20} color="#000000" style={{ marginRight: 6 }} />
                    <Text style={styles.playAllButtonText}>PLAY</Text>
                  </Pressable>
                )}
              </View>

              {/* Songs List */}
              <FlatList
                data={activeDetailData.tracks}
                keyExtractor={(item, index) => `${item.id}-${index}`}
                contentContainerStyle={styles.detailListContent}
                renderItem={({ item, index }) => (
                  <Pressable
                    style={styles.trackRow}
                    onPress={() => playTrack(item, activeDetailData.tracks)}
                  >
                    <Text style={styles.trackIndex}>{index + 1}</Text>
                    <Image source={{ uri: item.artwork }} style={styles.trackArtwork} />
                    <View style={styles.trackTextContainer}>
                      <View style={styles.trackTitleRow}>
                        {item.explicit && (
                          <View style={styles.explicitBadge}>
                            <Text style={styles.explicitText}>E</Text>
                          </View>
                        )}
                        <Text style={styles.trackTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                      </View>
                      <Text style={styles.trackArtist} numberOfLines={1}>
                        {item.artist}
                      </Text>
                    </View>
                    
                    <Pressable
                      style={styles.trackActionBtn}
                      onPress={() => {
                        if (activeDetailData.type === "playlist") {
                          removeTrackFromPlaylist(activeDetailData.id!, item.id);
                        } else {
                          // Unlinking from Likes removes it from Album too
                          removeTrackFromPlaylist("p-liked", item.id);
                        }
                      }}
                    >
                      <Ionicons name="trash-outline" size={20} color="#A7A7A7" />
                    </Pressable>
                  </Pressable>
                )}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Ionicons name="musical-notes-outline" size={64} color="#282828" />
                    <Text style={styles.emptyText}>This playlist is empty</Text>
                    <Text style={styles.emptySubtext}>Add songs from the Search tab!</Text>
                  </View>
                }
              />
              <MiniPlayer bottomOffset={0} />
            </SafeAreaView>
          )}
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: 60,
    marginTop: 10
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center"
  },
  profilePic: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FF5722",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12
  },
  profilePicText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold"
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold"
  },
  addButton: {
    padding: 4
  },
  headerRightButtons: {
    flexDirection: "row",
    alignItems: "center"
  },
  signOutButton: {
    padding: 8,
    marginRight: 10
  },
  artistRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10
  },
  artistAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: 16
  },
  tabRow: {
    flexDirection: "row",
    marginVertical: 16
  },
  tabButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#282828",
    marginRight: 8
  },
  tabButtonActive: {
    backgroundColor: "#1DB954"
  },
  tabText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold"
  },
  tabTextActive: {
    color: "#000000"
  },
  listContent: {
    paddingBottom: 120
  },
  playlistRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10
  },
  likedArtwork: {
    width: 64,
    height: 64,
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16
  },
  playlistArtworkBg: {
    width: 64,
    height: 64,
    borderRadius: 4,
    backgroundColor: "#282828",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16
  },
  playlistArtwork: {
    width: 64,
    height: 64,
    borderRadius: 4
  },
  playlistTextContainer: {
    flex: 1,
    justifyContent: "center"
  },
  playlistName: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold"
  },
  playlistSub: {
    color: "#A7A7A7",
    fontSize: 13,
    marginTop: 4
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 80,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center"
  },
  modalContent: {
    width: "80%",
    backgroundColor: "#282828",
    borderRadius: 8,
    padding: 24,
    alignItems: "center"
  },
  modalTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center"
  },
  modalInput: {
    width: "100%",
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: "#1DB954",
    color: "#FFFFFF",
    fontSize: 16,
    paddingHorizontal: 8,
    marginBottom: 24,
    textAlign: "center"
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%"
  },
  modalBtn: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center"
  },
  modalBtnCancel: {
    marginRight: 12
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
  },
  detailModalContainer: {
    flex: 1,
    backgroundColor: "#121212"
  },
  detailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)"
  },
  backButton: {
    padding: 4
  },
  detailHeaderTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    maxWidth: "70%"
  },
  detailHero: {
    alignItems: "center",
    paddingVertical: 24,
    backgroundColor: "#181818",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)"
  },
  detailHeroArtwork: {
    width: 140,
    height: 140,
    borderRadius: 8,
    marginBottom: 16
  },
  detailHeroArtworkBg: {
    width: 140,
    height: 140,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16
  },
  detailHeroTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    paddingHorizontal: 24,
    marginBottom: 4
  },
  detailHeroSub: {
    color: "#A7A7A7",
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 16
  },
  playAllButton: {
    backgroundColor: "#1DB954",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24
  },
  playAllButtonText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "bold",
    letterSpacing: 1
  },
  detailListContent: {
    paddingBottom: 100,
    paddingHorizontal: 16
  },
  trackRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.02)"
  },
  trackIndex: {
    color: "#A7A7A7",
    fontSize: 14,
    width: 28,
    textAlign: "center"
  },
  trackArtwork: {
    width: 40,
    height: 40,
    borderRadius: 4,
    marginRight: 12
  },
  trackTextContainer: {
    flex: 1,
    justifyContent: "center"
  },
  trackTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },
  trackTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    flex: 1
  },
  trackArtist: {
    color: "#A7A7A7",
    fontSize: 13,
    marginTop: 2
  },
  trackActionBtn: {
    padding: 8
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
  collageContainer: {
    overflow: "hidden"
  },
  collageRow: {
    flexDirection: "row",
    flex: 1
  },
  collageImage: {
    flex: 1,
    height: "100%"
  }
});
