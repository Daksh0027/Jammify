import React, { useState, useEffect, useRef, useMemo } from "react";
import { View, Text, StyleSheet, Pressable, Image, Modal, Dimensions, SafeAreaView, ScrollView, FlatList, ActivityIndicator, TextInput, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Slider from "@react-native-community/slider";
import { useAudio } from "../context/AudioContext";
import { fetchLyrics, LyricLine, LyricsData } from "../utils/lyrics";

interface NowPlayingModalProps {
  visible: boolean;
  onClose: () => void;
}

const { width, height } = Dimensions.get("window");

// Helper to map track ID to a premium background gradient
const getGradientColors = (trackId: string): [string, string] => {
  const map: Record<string, [string, string]> = {
    "1": ["#311b92", "#000000"], // Synthwave / Dark Purple
    "2": ["#0d47a1", "#000000"], // Lofi / Soft Blue
    "3": ["#e65100", "#000000"], // Acoustic / Warm Orange
    "4": ["#006064", "#000000"], // Cyberpunk / Neon Teal
    "5": ["#1b5e20", "#000000"], // Electronic / Emerald Green
    "6": ["#37474f", "#000000"], // Jazz / Slate Gray
    "7": ["#880e4f", "#000000"], // Dance / Bright Magenta
    "8": ["#4e342e", "#000000"]  // Ambient / Earthy Brown
  };
  return map[trackId] || ["#212121", "#000000"];
};

// Format seconds into MM:SS
const formatTime = (secs: number) => {
  if (isNaN(secs) || secs < 0) return "0:00";
  const minutes = Math.floor(secs / 60);
  const seconds = Math.floor(secs % 60);
  return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
};

export default function NowPlayingModal({ visible, onClose }: NowPlayingModalProps) {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isLoading,
    togglePlay,
    seek,
    next,
    previous,
    toggleLike,
    isLiked,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    volume,
    changeVolume,
    toggleFollowArtist,
    isFollowingArtist,
    playlists,
    addTrackToPlaylist,
    createPlaylist
  } = useAudio();

  const primaryArtist = currentTrack.artist.split(",")[0].trim();
  const isFollowing = isFollowingArtist(primaryArtist);

  // Playlist adding states
  const [playlistModalVisible, setPlaylistModalVisible] = useState(false);
  const [createPlaylistVisible, setCreatePlaylistVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");

  const handleOpenPlaylistSelector = () => {
    setPlaylistModalVisible(true);
    setCreatePlaylistVisible(false);
    setNewPlaylistName("");
  };

  const handleSelectPlaylist = (playlistId: string) => {
    addTrackToPlaylist(playlistId, currentTrack);
    setPlaylistModalVisible(false);
    Alert.alert("Success", `Added "${currentTrack.title}" to playlist!`);
  };

  const handleCreateAndAddPlaylist = async () => {
    if (newPlaylistName.trim()) {
      const newId = await createPlaylist(newPlaylistName.trim());
      addTrackToPlaylist(newId, currentTrack);
      setPlaylistModalVisible(false);
      Alert.alert("Success", `Created playlist and added "${currentTrack.title}"!`);
    }
  };

  const [lyrics, setLyrics] = useState<LyricsData | null>(null);
  const [loadingLyrics, setLoadingLyrics] = useState<boolean>(false);
  const [showLyrics, setShowLyrics] = useState<boolean>(false);

  const flatListRef = useRef<FlatList<LyricLine>>(null);

  // Fetch lyrics when track changes
  useEffect(() => {
    if (!currentTrack) return;

    setLyrics(null);
    setLoadingLyrics(true);

    let isMounted = true;
    fetchLyrics(
      currentTrack.title,
      currentTrack.artist,
      currentTrack.album || "",
      currentTrack.duration
    )
      .then((res) => {
        if (isMounted) {
          setLyrics(res);
          setLoadingLyrics(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load lyrics:", err);
        if (isMounted) {
          setLyrics(null);
          setLoadingLyrics(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [currentTrack]);

  // Compute active lyric line based on current time
  const activeLineIndex = useMemo(() => {
    if (!lyrics || !lyrics.synced || lyrics.lines.length === 0) return -1;

    let index = -1;
    for (let i = 0; i < lyrics.lines.length; i++) {
      if (lyrics.lines[i].time <= currentTime) {
        index = i;
      } else {
        break;
      }
    }
    return index;
  }, [lyrics, currentTime]);

  // Scroll to active line in FlatList
  useEffect(() => {
    if (showLyrics && flatListRef.current && activeLineIndex !== -1 && lyrics?.synced) {
      flatListRef.current.scrollToIndex({
        index: activeLineIndex,
        viewPosition: 0.3,
        animated: true,
      });
    }
  }, [activeLineIndex, showLyrics, lyrics?.synced]);

  const onScrollToIndexFailed = (info: { index: number; highestMeasuredFrameIndex: number; averageItemLength: number }) => {
    setTimeout(() => {
      flatListRef.current?.scrollToIndex({
        index: info.index,
        viewPosition: 0.3,
        animated: false,
      });
    }, 100);
  };

  // Removed getItemLayout to support dynamic text wrapping

  const getPreviewText = () => {
    if (loadingLyrics) return "Loading lyrics...";
    if (!lyrics) return "Lyrics not available";
    if (lyrics.synced && lyrics.lines.length > 0) {
      const activeLine = lyrics.lines[activeLineIndex !== -1 ? activeLineIndex : 0];
      return activeLine ? activeLine.text : "...";
    }
    if (lyrics.plainText) {
      return lyrics.plainText.split("\n").slice(0, 2).join("\n");
    }
    return "Lyrics";
  };

  if (!currentTrack) return null;

  const gradientColors = getGradientColors(currentTrack.id);
  const liked = isLiked(currentTrack.id);

  const handleNextRepeatMode = () => {
    if (repeat === "off") setRepeat("all");
    else if (repeat === "all") setRepeat("one");
    else setRepeat("off");
  };

  const renderLyricItem = ({ item, index }: { item: LyricLine; index: number }) => {
    const isActive = index === activeLineIndex;
    return (
      <Pressable
        onPress={() => seek(item.time)}
        style={styles.lyricLineContainer}
      >
        <Text
          style={[
            styles.lyricLineText,
            isActive ? styles.lyricLineActive : styles.lyricLineInactive,
          ]}
        >
          {item.text}
        </Text>
      </Pressable>
    );
  };

  if (showLyrics) {
    return (
      <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={() => setShowLyrics(false)}>
        <LinearGradient colors={gradientColors} style={styles.gradientContainer}>
          <SafeAreaView style={styles.safeArea}>
            {/* Lyrics Header */}
            <View style={styles.lyricsHeader}>
              <Pressable onPress={() => setShowLyrics(false)} style={styles.headerButton}>
                <Ionicons name="arrow-back-sharp" size={28} color="#FFFFFF" />
              </Pressable>
              <View style={styles.lyricsHeaderInfo}>
                <Text style={styles.lyricsHeaderTitle} numberOfLines={1}>
                  {currentTrack.title}
                </Text>
                <Text style={styles.lyricsHeaderArtist} numberOfLines={1}>
                  {currentTrack.artist}
                </Text>
              </View>
              <View style={{ width: 44 }} />
            </View>

            {/* Lyrics Content */}
            {loadingLyrics ? (
              <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#FFFFFF" />
              </View>
            ) : !lyrics ? (
              <View style={styles.centerContainer}>
                <Text style={styles.noLyricsText}>Lyrics not available</Text>
              </View>
            ) : lyrics.synced ? (
              <FlatList
                ref={flatListRef}
                data={lyrics.lines}
                keyExtractor={(item, index) => `${item.time}-${index}`}
                renderItem={renderLyricItem}
                initialNumToRender={100}
                onScrollToIndexFailed={onScrollToIndexFailed}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                  styles.lyricsListContent,
                  {
                    paddingTop: height * 0.25,
                    paddingBottom: height * 0.4,
                  }
                ]}
              />
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.plainLyricsContainer}
              >
                <Text style={styles.plainLyricsText}>{lyrics.plainText}</Text>
              </ScrollView>
            )}

            {/* Compact Bottom Player Controls */}
            <View style={styles.lyricsBottomContainer}>
              <Slider
                style={styles.lyricsSlider}
                minimumValue={0}
                maximumValue={duration || 1}
                value={currentTime}
                onSlidingComplete={seek}
                minimumTrackTintColor="#FFFFFF"
                maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
                thumbTintColor="#FFFFFF"
              />
              <View style={styles.lyricsControlsRow}>
                <View style={styles.lyricsMiniTrackInfo}>
                  <Text style={styles.lyricsMiniTitle} numberOfLines={1}>
                    {currentTrack.title}
                  </Text>
                  <Text style={styles.lyricsMiniArtist} numberOfLines={1}>
                    {currentTrack.artist}
                  </Text>
                </View>
                <View style={styles.lyricsMiniButtons}>
                  <Pressable onPress={previous} style={styles.lyricsMiniButton}>
                    <Ionicons name="play-skip-back-sharp" size={22} color="#FFFFFF" />
                  </Pressable>
                  <Pressable onPress={togglePlay} style={styles.lyricsMiniPlayButton}>
                    <Ionicons
                      name={isPlaying ? "pause-sharp" : "play-sharp"}
                      size={24}
                      color="#000000"
                    />
                  </Pressable>
                  <Pressable onPress={() => next(false)} style={styles.lyricsMiniButton}>
                    <Ionicons name="play-skip-forward-sharp" size={22} color="#FFFFFF" />
                  </Pressable>
                </View>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <LinearGradient colors={gradientColors} style={styles.gradientContainer}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={onClose} style={styles.headerButton}>
              <Ionicons name="chevron-down-sharp" size={30} color="#FFFFFF" />
            </Pressable>
            <View style={styles.headerTextContainer}>
              <Text style={styles.headerSub}>PLAYING FROM PLAYLIST</Text>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {currentTrack.album}
              </Text>
            </View>
            <Pressable style={styles.headerButton}>
              <Ionicons name="ellipsis-horizontal-sharp" size={24} color="#FFFFFF" />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContainer}
          >
            {/* Album Art */}
            <View style={styles.artworkContainer}>
              <Image source={{ uri: currentTrack.artwork }} style={styles.artwork} />
            </View>

            {/* Song Info */}
            <View style={styles.infoContainer}>
              <View style={styles.titleContainer}>
                <View style={styles.titleRow}>
                  {currentTrack.explicit && (
                    <View style={styles.explicitBadge}>
                      <Text style={styles.explicitText}>E</Text>
                    </View>
                  )}
                  <Text style={styles.songTitle} numberOfLines={1}>
                    {currentTrack.title}
                  </Text>
                </View>
                <View style={styles.artistRow}>
                  <Text style={styles.songArtist} numberOfLines={1}>
                    {currentTrack.artist}
                  </Text>
                  <Pressable
                    onPress={() => toggleFollowArtist(primaryArtist, primaryArtist, { image: currentTrack.artwork })}
                    style={[styles.followBadge, isFollowing && styles.followBadgeActive]}
                  >
                    <Text style={[styles.followBadgeText, isFollowing && styles.followBadgeTextActive]}>
                      {isFollowing ? "Following" : "Follow"}
                    </Text>
                  </Pressable>
                </View>
              </View>
              <View style={styles.metadataActions}>
                <Pressable onPress={handleOpenPlaylistSelector} style={styles.playlistAddButton}>
                  <Ionicons name="add-circle-outline" size={28} color="#FFFFFF" />
                </Pressable>
                <Pressable onPress={() => toggleLike(currentTrack)} style={styles.likeButton}>
                  <Ionicons
                    name={liked ? "heart-sharp" : "heart-outline"}
                    size={28}
                    color={liked ? "#1DB954" : "#FFFFFF"}
                  />
                </Pressable>
              </View>
            </View>

            {/* Progress Slider */}
            <View style={styles.sliderContainer}>
              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={duration || 1}
                value={currentTime}
                onSlidingComplete={seek}
                minimumTrackTintColor="#FFFFFF"
                maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
                thumbTintColor="#FFFFFF"
              />
              <View style={styles.timeRow}>
                <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
                <Text style={styles.timeText}>
                  {formatTime(duration ? duration - currentTime : 0)}
                </Text>
              </View>
            </View>

            {/* Control Bar */}
            <View style={styles.controlsRow}>
              <Pressable onPress={() => setShuffle(!shuffle)} style={styles.controlButton}>
                <Ionicons
                  name="shuffle-sharp"
                  size={26}
                  color={shuffle ? "#1DB954" : "rgba(255, 255, 255, 0.6)"}
                />
              </Pressable>

              <Pressable onPress={previous} style={styles.controlButton}>
                <Ionicons name="play-skip-back-sharp" size={32} color="#FFFFFF" />
              </Pressable>

              <Pressable onPress={togglePlay} style={styles.playButton}>
                <Ionicons
                  name={isPlaying ? "pause-sharp" : "play-sharp"}
                  size={36}
                  color="#000000"
                />
              </Pressable>

              <Pressable onPress={() => next(false)} style={styles.controlButton}>
                <Ionicons name="play-skip-forward-sharp" size={32} color="#FFFFFF" />
              </Pressable>

              <Pressable onPress={handleNextRepeatMode} style={styles.controlButton}>
                <View style={styles.repeatIconContainer}>
                  <Ionicons
                    name={repeat === "one" ? "repeat-sharp" : "repeat-sharp"}
                    size={26}
                    color={repeat !== "off" ? "#1DB954" : "rgba(255, 255, 255, 0.6)"}
                  />
                  {repeat === "one" && <Text style={styles.repeatBadge}>1</Text>}
                </View>
              </Pressable>
            </View>

            {/* Volume Control */}
            <View style={styles.volumeContainer}>
              <Ionicons name="volume-mute-sharp" size={20} color="rgba(255, 255, 255, 0.6)" />
              <Slider
                style={styles.volumeSlider}
                minimumValue={0}
                maximumValue={1}
                value={volume}
                onValueChange={changeVolume}
                minimumTrackTintColor="#FFFFFF"
                maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
                thumbTintColor="#FFFFFF"
              />
              <Ionicons name="volume-high-sharp" size={20} color="rgba(255, 255, 255, 0.6)" />
            </View>

            {/* Lyrics Preview Card */}
            <Pressable onPress={() => setShowLyrics(true)} style={styles.lyricsPreviewCard}>
              <View style={styles.lyricsPreviewHeader}>
                <Text style={styles.lyricsPreviewTitle}>LYRICS</Text>
                <Ionicons name="expand-sharp" size={14} color="#FFFFFF" />
              </View>
              <Text style={styles.lyricsPreviewText} numberOfLines={2}>
                {getPreviewText()}
              </Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>

      {/* Playlist Selector Modal for Player */}
      <Modal
        visible={playlistModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPlaylistModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setPlaylistModalVisible(false)}>
          <View style={styles.optionsSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.optionsHeader}>
              <Image source={{ uri: currentTrack.artwork }} style={styles.optionsArtwork} />
              <View style={styles.optionsMeta}>
                <Text style={styles.optionsTitle} numberOfLines={1}>{currentTrack.title}</Text>
                <Text style={styles.optionsArtist} numberOfLines={1}>{currentTrack.artist}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {!createPlaylistVisible ? (
              <View style={styles.optionsList}>
                <View style={styles.selectorHeader}>
                  <Text style={styles.selectorTitle}>Add to Playlist</Text>
                </View>

                {/* Create playlist option */}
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
            ) : (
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
          </View>
        </Pressable>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1
  },
  safeArea: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 20
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 60,
    marginTop: 10
  },
  headerButton: {
    padding: 8
  },
  headerTextContainer: {
    flex: 1,
    alignItems: "center"
  },
  headerSub: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1.2
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
    marginTop: 2
  },
  scrollContainer: {
    paddingBottom: 30
  },
  artworkContainer: {
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 20
  },
  artwork: {
    width: width * 0.85,
    height: width * 0.85,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15
  },
  infoContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20
  },
  titleContainer: {
    flex: 1,
    paddingRight: 20
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%"
  },
  explicitBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.6)",
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginRight: 8,
    justifyContent: "center",
    alignItems: "center"
  },
  explicitText: {
    color: "#000000",
    fontSize: 10,
    fontWeight: "bold",
    lineHeight: 12
  },
  songTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
    flex: 1
  },
  artistRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4
  },
  songArtist: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 18,
    flex: 1
  },
  followBadge: {
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.4)",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 10
  },
  followBadgeActive: {
    borderColor: "#1DB954",
    backgroundColor: "rgba(29, 185, 84, 0.1)"
  },
  followBadgeText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 11,
    fontWeight: "bold"
  },
  followBadgeTextActive: {
    color: "#1DB954"
  },
  likeButton: {
    padding: 8
  },
  sliderContainer: {
    marginBottom: 20
  },
  slider: {
    width: "100%",
    height: 40
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 5
  },
  timeText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 12
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 30
  },
  controlButton: {
    padding: 10
  },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4
  },
  repeatIconContainer: {
    position: "relative"
  },
  repeatBadge: {
    position: "absolute",
    top: -4,
    right: -6,
    backgroundColor: "#1DB954",
    color: "#000000",
    fontSize: 9,
    fontWeight: "bold",
    borderRadius: 6,
    width: 12,
    height: 12,
    textAlign: "center",
    lineHeight: 12,
    overflow: "hidden"
  },
  volumeContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    marginBottom: 20
  },
  volumeSlider: {
    flex: 1,
    height: 40,
    marginHorizontal: 15
  },
  // Lyrics Preview Card
  lyricsPreviewCard: {
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 16,
    padding: 20,
    marginVertical: 10,
    minHeight: 130,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  },
  lyricsPreviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10
  },
  lyricsPreviewTitle: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.5
  },
  lyricsPreviewText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    lineHeight: 24
  },
  // Fullscreen Lyrics
  lyricsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 60,
    paddingHorizontal: 10
  },
  lyricsHeaderInfo: {
    flex: 1,
    alignItems: "center"
  },
  lyricsHeaderTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold"
  },
  lyricsHeaderArtist: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 12,
    marginTop: 2
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  },
  noLyricsText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 18,
    fontWeight: "bold"
  },
  lyricsListContent: {
    paddingHorizontal: 24
  },
  lyricLineContainer: {
    paddingVertical: 12,
    justifyContent: "center",
    minHeight: 60
  },
  lyricLineText: {
    fontSize: 24,
    fontWeight: "bold",
    lineHeight: 32
  },
  lyricLineActive: {
    color: "#FFFFFF"
  },
  lyricLineInactive: {
    color: "rgba(255, 255, 255, 0.35)"
  },
  plainLyricsContainer: {
    paddingHorizontal: 24,
    paddingVertical: 30
  },
  plainLyricsText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 22,
    fontWeight: "bold",
    lineHeight: 34
  },
  lyricsBottomContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10
  },
  lyricsSlider: {
    width: "100%",
    height: 30
  },
  lyricsControlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 5
  },
  lyricsMiniTrackInfo: {
    flex: 1,
    marginRight: 15
  },
  lyricsMiniTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold"
  },
  lyricsMiniArtist: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 11,
    marginTop: 1
  },
  lyricsMiniButtons: {
    flexDirection: "row",
    alignItems: "center"
  },
  lyricsMiniButton: {
    padding: 8
  },
  lyricsMiniPlayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 8
  },
  metadataActions: {
    flexDirection: "row",
    alignItems: "center"
  },
  playlistAddButton: {
    padding: 8,
    marginRight: 8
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
  selectorTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    flex: 1,
    textAlign: "center"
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
