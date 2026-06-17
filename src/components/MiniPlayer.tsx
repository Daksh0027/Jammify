import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAudio } from "../context/AudioContext";
import NowPlayingModal from "./NowPlayingModal";

export default function MiniPlayer({ bottomOffset = 64 }: { bottomOffset?: number }) {
  const { currentTrack, isPlaying, currentTime, duration, togglePlay, next } = useAudio();
  const [modalVisible, setModalVisible] = useState(false);
  const insets = useSafeAreaInsets();

  if (!currentTrack) return null;

  const progress = duration > 0 ? currentTime / duration : 0;

  return (
    <>
      <Pressable
        style={[styles.container, { bottom: bottomOffset + insets.bottom }]}
        onPress={() => setModalVisible(true)}
      >
        <View style={styles.row}>
          <Image source={{ uri: currentTrack.artwork }} style={styles.artwork} />
          <View style={styles.textContainer}>
            <View style={styles.titleRow}>
              {currentTrack.explicit && (
                <View style={styles.explicitBadge}>
                  <Text style={styles.explicitText}>E</Text>
                </View>
              )}
              <Text style={styles.title} numberOfLines={1}>
                {currentTrack.title}
              </Text>
            </View>
            <Text style={styles.artist} numberOfLines={1}>
              {currentTrack.artist}
            </Text>
          </View>
          <View style={styles.controls}>
            <Pressable onPress={togglePlay} style={styles.iconButton}>
              <Ionicons
                name={isPlaying ? "pause-sharp" : "play-sharp"}
                size={26}
                color="#FFFFFF"
              />
            </Pressable>
            <Pressable onPress={() => next(false)} style={styles.iconButton}>
              <Ionicons name="play-skip-forward-sharp" size={26} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
        </View>
      </Pressable>

      <NowPlayingModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 8,
    right: 8,
    backgroundColor: "#212121",
    borderRadius: 8,
    height: 60,
    justifyContent: "space-between",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000
  },
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8
  },
  artwork: {
    width: 44,
    height: 44,
    borderRadius: 4,
    marginRight: 10
  },
  textContainer: {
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
  title: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
    flex: 1
  },
  artist: {
    color: "#A7A7A7",
    fontSize: 12
  },
  controls: {
    flexDirection: "row",
    alignItems: "center"
  },
  iconButton: {
    padding: 8,
    marginLeft: 4
  },
  progressBarBg: {
    height: 2,
    backgroundColor: "#444444",
    width: "100%"
  },
  progressBar: {
    height: 2,
    backgroundColor: "#1DB954" // Spotify Green
  }
});
