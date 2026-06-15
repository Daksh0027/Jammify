import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Image, SafeAreaView, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAudio } from "../../context/AudioContext";
import { TRACKS, Track, API_BASE_URL } from "../../data/tracks";

export default function HomeScreen() {
  const { playTrack, playlists } = useAudio();
  const [trendingTracks, setTrendingTracks] = useState<Track[]>([]);
  const [lofiTracks, setLofiTracks] = useState<Track[]>([]);
  const [acousticTracks, setAcousticTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return "Good morning";
    if (hr < 17) return "Good afternoon";
    return "Good evening";
  };

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const headers = { "cookie": "L=english" };
        const [resTrending, resLofi, resAcoustic] = await Promise.all([
          fetch(`${API_BASE_URL}/api/search/songs?query=Trending%20Hits`, { headers }),
          fetch(`${API_BASE_URL}/api/search/songs?query=Lofi%20Chill`, { headers }),
          fetch(`${API_BASE_URL}/api/search/songs?query=Acoustic%20Sunset`, { headers })
        ]);
        const [trendingData, lofiData, acousticData] = await Promise.all([
          resTrending.json(),
          resLofi.json(),
          resAcoustic.json()
        ]);
        
        const mapItems = (results: any[]) =>
          results.map((item: any) => ({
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

        if (trendingData.success && trendingData.data.results) {
          setTrendingTracks(mapItems(trendingData.data.results));
        }
        if (lofiData.success && lofiData.data.results) {
          setLofiTracks(mapItems(lofiData.data.results));
        }
        if (acousticData.success && acousticData.data.results) {
          setAcousticTracks(mapItems(acousticData.data.results));
        }
      } catch (err) {
        console.error("Home fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHomeData();
  }, []);

  // Quick mixes mapping to specific tracks
  const quickMixes = [
    { title: "Liked Songs", image: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=200&q=80", type: "liked" },
    { title: "Midnight Drive", image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&q=80", type: "trending" },
    { title: "Lazy Sunday Lofi", image: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=200&q=80", type: "lofi" },
    { title: "Acoustic Sunset", image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200&q=80", type: "acoustic" },
    { title: "Cyberpunk Alley", image: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=200&q=80", type: "lofi" },
    { title: "Chill Jazz Lounge", image: "https://images.unsplash.com/photo-1487180142328-054b783fc471?w=200&q=80", type: "acoustic" }
  ];

  const handleQuickPlay = (type: string, title: string) => {
    if (type === "liked") {
      const likedSongs = playlists.find((pl) => pl.id === "p-liked")?.tracks || [];
      if (likedSongs.length > 0) {
        playTrack(likedSongs[0], likedSongs);
      } else {
        // Fallback to trending
        if (trendingTracks.length > 0) {
          playTrack(trendingTracks[0], trendingTracks);
        } else {
          playTrack(TRACKS[0], TRACKS);
        }
      }
      return;
    }

    const sourceQueue = type === "lofi" ? lofiTracks : type === "acoustic" ? acousticTracks : trendingTracks;
    if (sourceQueue.length > 0) {
      const index = Math.min(quickMixes.findIndex(q => q.title === title) % sourceQueue.length, sourceQueue.length - 1);
      playTrack(sourceQueue[index], sourceQueue);
    } else {
      playTrack(TRACKS[0], TRACKS);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1DB954" />
          <Text style={styles.loadingText}>Loading Jammify...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <View style={styles.headerIcons}>
            <Pressable style={styles.headerButton}>
              <Ionicons name="notifications-outline" size={24} color="#FFFFFF" />
            </Pressable>
            <Pressable style={styles.headerButton}>
              <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Quick Grid (2x3) */}
        <View style={styles.gridContainer}>
          {quickMixes.map((mix, index) => (
            <Pressable
              key={index}
              style={styles.gridCard}
              onPress={() => handleQuickPlay(mix.type, mix.title)}
            >
              <Image source={{ uri: mix.image }} style={styles.gridImage} />
              <Text style={styles.gridText} numberOfLines={2}>
                {mix.title}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Recently Played Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trending Now</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            {trendingTracks.map((track) => (
              <Pressable
                key={track.id}
                style={styles.trackCard}
                onPress={() => playTrack(track, trendingTracks)}
              >
                <Image source={{ uri: track.artwork }} style={styles.trackImage} />
                <View style={styles.titleRow}>
                  {track.explicit && (
                    <View style={styles.explicitBadge}>
                      <Text style={styles.explicitText}>E</Text>
                    </View>
                  )}
                  <Text style={styles.trackTitle} numberOfLines={1}>
                    {track.title}
                  </Text>
                </View>
                <Text style={styles.trackArtist} numberOfLines={1}>
                  {track.artist}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Made for You Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Chill & Lofi Vibes</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            {lofiTracks.slice(0, 8).map((track) => (
              <Pressable
                key={track.id}
                style={styles.playlistCard}
                onPress={() => playTrack(track, lofiTracks)}
              >
                <Image source={{ uri: track.artwork }} style={styles.playlistImage} />
                <View style={styles.titleRow}>
                  {track.explicit && (
                    <View style={styles.explicitBadge}>
                      <Text style={styles.explicitText}>E</Text>
                    </View>
                  )}
                  <Text style={styles.playlistTitle} numberOfLines={1}>
                    {track.title}
                  </Text>
                </View>
                <Text style={styles.playlistDesc} numberOfLines={2}>
                  {track.artist}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Acoustic Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Acoustic & Melodic</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            {acousticTracks.slice(0, 8).map((track) => (
              <Pressable
                key={track.id}
                style={styles.playlistCard}
                onPress={() => playTrack(track, acousticTracks)}
              >
                <Image source={{ uri: track.artwork }} style={styles.playlistImage} />
                <View style={styles.titleRow}>
                  {track.explicit && (
                    <View style={styles.explicitBadge}>
                      <Text style={styles.explicitText}>E</Text>
                    </View>
                  )}
                  <Text style={styles.playlistTitle} numberOfLines={1}>
                    {track.title}
                  </Text>
                </View>
                <Text style={styles.playlistDesc} numberOfLines={2}>
                  {track.artist}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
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
    backgroundColor: "#000000"
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 120
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20
  },
  greeting: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold"
  },
  headerIcons: {
    flexDirection: "row"
  },
  headerButton: {
    marginLeft: 16,
    padding: 4
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 24
  },
  gridCard: {
    width: "48.5%",
    height: 56,
    backgroundColor: "#282828",
    borderRadius: 4,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    overflow: "hidden"
  },
  gridImage: {
    width: 56,
    height: 56
  },
  gridText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
    marginLeft: 8,
    flex: 1,
    paddingRight: 4
  },
  section: {
    marginBottom: 24
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12
  },
  horizontalScroll: {
    marginLeft: -16,
    paddingLeft: 16
  },
  trackCard: {
    width: 120,
    marginRight: 16
  },
  trackImage: {
    width: 120,
    height: 120,
    borderRadius: 6,
    marginBottom: 8
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginTop: 4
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
  trackTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
    flex: 1
  },
  trackArtist: {
    color: "#A7A7A7",
    fontSize: 11,
    marginTop: 2
  },
  playlistCard: {
    width: 140,
    marginRight: 16
  },
  playlistImage: {
    width: 140,
    height: 140,
    borderRadius: 6,
    marginBottom: 8
  },
  playlistTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
    flex: 1
  },
  playlistDesc: {
    color: "#A7A7A7",
    fontSize: 11,
    marginTop: 4,
    lineHeight: 14
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000000"
  },
  loadingText: {
    color: "#A7A7A7",
    fontSize: 14,
    marginTop: 12,
    fontWeight: "bold"
  }
});
