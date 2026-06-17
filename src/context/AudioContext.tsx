import React, { createContext, useContext, useState, useEffect } from "react";
import TrackPlayer, {
  Capability,
  State,
  Event,
  usePlaybackState,
  useProgress,
} from "react-native-track-player";
import { Track, TRACKS } from "../data/tracks";
import { useAuth } from "@clerk/expo";
import { createSupabaseClient } from "../utils/supabase";

interface Playlist {
  id: string;
  name: string;
  tracks: Track[];
}

export interface FollowedArtist {
  id: string;
  name: string;
  metadata: any;
}

interface AudioContextType {
  currentTrack: Track;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLoading: boolean;
  queue: Track[];
  likedTracks: Track[];
  playlists: Playlist[];
  followedArtists: FollowedArtist[];
  shuffle: boolean;
  repeat: "off" | "all" | "one";
  playTrack: (track: Track, customQueue?: Track[]) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  next: (auto?: boolean) => void;
  previous: () => void;
  toggleLike: (track: Track) => void;
  isLiked: (trackId: string) => boolean;
  createPlaylist: (name: string) => Promise<string>;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  toggleFollowArtist: (artistId: string, artistName: string, artistMetadata: any) => void;
  isFollowingArtist: (artistId: string) => boolean;
  setShuffle: (enabled: boolean) => void;
  setRepeat: (mode: "off" | "all" | "one") => void;
  volume: number;
  changeVolume: (val: number) => void;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

// Helper to robustly parse track metadata from both mobile and desktop web structures
export const parseTrackMetadata = (meta: any): Track => {
  if (!meta) return { id: "", title: "", artist: "", album: "", artwork: "", url: "", duration: 0 };
  return {
    id: meta.id || "",
    title: meta.title || "",
    artist: meta.artist || "",
    album: meta.album || "",
    artwork: meta.artwork || meta.coverUrl || "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400&q=80",
    url: meta.url || meta.audioUrl || "",
    duration: typeof meta.duration === "number" ? meta.duration : (meta.durationSec || 0),
    explicit: meta.explicit,
  };
};

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { getToken, userId } = useAuth();

  // Keep a ref to the latest getToken function to avoid stale closures in a stable Supabase client
  const getTokenRef = React.useRef(getToken);
  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  // Create stable Supabase client instance that refers to the latest getToken ref
  const supabase = React.useMemo(() => {
    return createSupabaseClient((options) => getTokenRef.current(options));
  }, []);

  const [currentTrack, setCurrentTrack] = useState<Track>(TRACKS[0]);
  const [queue, setQueue] = useState<Track[]>(TRACKS);
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([
    {
      id: "p-liked",
      name: "Liked Songs",
      tracks: []
    }
  ]);
  const [followedArtists, setFollowedArtists] = useState<FollowedArtist[]>([]);
  const [shuffle, setShuffleState] = useState<boolean>(false);
  const [repeat, setRepeatState] = useState<"off" | "all" | "one">("off");
  const [volume, setVolumeState] = useState<number>(0.8);

  const [isPlayerReady, setIsPlayerReady] = useState(false);

  // Initialize TrackPlayer and register options
  useEffect(() => {
    let isMounted = true;
    const initPlayer = async () => {
      try {
        await TrackPlayer.setupPlayer({});
        await TrackPlayer.updateOptions({
          capabilities: [
            Capability.Play,
            Capability.Pause,
            Capability.SkipToNext,
            Capability.SkipToPrevious,
            Capability.SeekTo,
          ],
          compactCapabilities: [
            Capability.Play,
            Capability.Pause,
            Capability.SkipToNext,
            Capability.SkipToPrevious,
          ],
        });
        if (isMounted) {
          setIsPlayerReady(true);
        }
      } catch (err) {
        console.log("TrackPlayer setup error or already active:", err);
        if (isMounted) {
          setIsPlayerReady(true);
        }
      }
    };
    initPlayer();
    return () => {
      isMounted = false;
    };
  }, []);

  const playbackState = usePlaybackState();
  const progress = useProgress();

  const isPlaying = playbackState.state === State.Playing || (playbackState as any) === State.Playing;
  const isLoading =
    playbackState.state === State.Buffering ||
    playbackState.state === State.Loading ||
    (playbackState as any) === State.Buffering ||
    (playbackState as any) === State.Loading;
  const currentTime = progress.position;
  const duration = progress.duration || currentTrack?.duration || 0;

  // Synchronize player volume with state
  useEffect(() => {
    if (isPlayerReady) {
      TrackPlayer.setVolume(volume).catch((err) => console.log("Volume set error:", err));
    }
  }, [volume, isPlayerReady]);

  // Load user data from Supabase on sign-in
  useEffect(() => {
    if (!userId) return;

    const loadLikedTracks = async () => {
      try {
        const { data, error } = await supabase
          .from("liked_tracks")
          .select("track_metadata")
          .eq("user_id", userId);

        if (error) throw error;
        if (data) {
          const tracks: Track[] = data.map((d: any) => parseTrackMetadata(d.track_metadata));
          setLikedTracks(tracks);
          setPlaylists((prev) =>
            prev.map((pl) => (pl.id === "p-liked" ? { ...pl, tracks } : pl))
          );
        }
      } catch (err) {
        console.error("Failed to load liked tracks from Supabase:", err);
      }
    };

    const loadPlaylists = async () => {
      try {
        const { data: playlistsData, error: playlistsError } = await supabase
          .from("playlists")
          .select("*")
          .eq("user_id", userId);

        if (playlistsError) throw playlistsError;

        if (playlistsData && playlistsData.length > 0) {
          const playlistIds = playlistsData.map((p: any) => p.id);
          const { data: tracksData, error: tracksError } = await supabase
            .from("playlist_tracks")
            .select("*")
            .in("playlist_id", playlistIds)
            .order("position", { ascending: true });

          if (tracksError) throw tracksError;

          const mappedPlaylists = playlistsData.map((p: any) => {
            const tracksForPlaylist = tracksData
              ? tracksData
                  .filter((t: any) => t.playlist_id === p.id)
                  .map((t: any) => parseTrackMetadata(t.track_metadata))
              : [];
            return {
              id: p.id,
              name: p.title,
              tracks: tracksForPlaylist
            };
          });

          setPlaylists((prev) => {
            const likedPlaylist = prev.find((pl) => pl.id === "p-liked") || {
              id: "p-liked",
              name: "Liked Songs",
              tracks: []
            };
            return [likedPlaylist, ...mappedPlaylists];
          });
        }
      } catch (err) {
        console.error("Failed to load playlists from Supabase:", err);
      }
    };

    const loadFollowedArtists = async () => {
      try {
        const { data, error } = await supabase
          .from("followed_artists")
          .select("*")
          .eq("user_id", userId);

        if (error) throw error;
        if (data) {
          const artists: FollowedArtist[] = data.map((d: any) => ({
            id: d.artist_id,
            name: d.artist_name,
            metadata: d.artist_metadata
          }));
          setFollowedArtists(artists);
        }
      } catch (err) {
        console.error("Failed to load followed artists from Supabase:", err);
      }
    };

    loadLikedTracks();
    loadPlaylists();
    loadFollowedArtists();
  }, [userId, supabase]);

  const playTrack = async (track: Track, customQueue?: Track[]) => {
    setCurrentTrack(track);
    if (customQueue) {
      setQueue(customQueue);
    }
    
    if (!isPlayerReady) return;

    try {
      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: track.id,
        url: track.url,
        title: track.title,
        artist: track.artist,
        album: track.album || "",
        artwork: track.artwork,
        duration: track.duration,
      });
      await TrackPlayer.play();
    } catch (err) {
      console.error("TrackPlayer play error:", err);
    }
  };

  const togglePlay = async () => {
    if (!isPlayerReady) return;
    try {
      if (isPlaying) {
        await TrackPlayer.pause();
      } else {
        await TrackPlayer.play();
      }
    } catch (err) {
      console.error("TrackPlayer togglePlay error:", err);
    }
  };

  const seek = async (seconds: number) => {
    if (!isPlayerReady) return;
    try {
      await TrackPlayer.seekTo(seconds);
    } catch (err) {
      console.error("TrackPlayer seek error:", err);
    }
  };

  const changeVolume = (val: number) => {
    setVolumeState(val);
  };

  const next = (auto = false) => {
    if (auto && repeat === "one") {
      seek(0);
      TrackPlayer.play().catch((err) => console.log(err));
      return;
    }

    if (queue.length === 0) return;

    let nextIndex = 0;
    if (shuffle) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else {
      const currIdx = queue.findIndex((t) => t.id === currentTrack.id);
      if (currIdx === -1) {
        nextIndex = 0;
      } else if (currIdx === queue.length - 1) {
        if (repeat === "all") {
          nextIndex = 0;
        } else {
          if (auto) {
            seek(0);
            TrackPlayer.pause().catch((err) => console.log(err));
            return;
          } else {
            nextIndex = 0;
          }
        }
      } else {
        nextIndex = currIdx + 1;
      }
    }

    const nextTrack = queue[nextIndex];
    playTrack(nextTrack);
  };

  const previous = () => {
    if (currentTime > 3) {
      seek(0);
      return;
    }

    if (queue.length === 0) return;

    let prevIndex = 0;
    if (shuffle) {
      prevIndex = Math.floor(Math.random() * queue.length);
    } else {
      const currIdx = queue.findIndex((t) => t.id === currentTrack.id);
      if (currIdx === -1) {
        prevIndex = 0;
      } else if (currIdx === 0) {
        prevIndex = repeat === "all" ? queue.length - 1 : 0;
      } else {
        prevIndex = currIdx - 1;
      }
    }

    const prevTrack = queue[prevIndex];
    playTrack(prevTrack);
  };

  const nextRef = React.useRef(next);
  const previousRef = React.useRef(previous);
  useEffect(() => {
    nextRef.current = next;
    previousRef.current = previous;
  });

  // Setup remote event listeners
  useEffect(() => {
    if (!isPlayerReady) return;

    const remotePlaySub = TrackPlayer.addEventListener(Event.RemotePlay, () => {
      TrackPlayer.play().catch((err) => console.log(err));
    });
    const remotePauseSub = TrackPlayer.addEventListener(Event.RemotePause, () => {
      TrackPlayer.pause().catch((err) => console.log(err));
    });
    const remoteNextSub = TrackPlayer.addEventListener(Event.RemoteNext, () => {
      nextRef.current();
    });
    const remotePrevSub = TrackPlayer.addEventListener(Event.RemotePrevious, () => {
      previousRef.current();
    });
    const remoteSeekSub = TrackPlayer.addEventListener(Event.RemoteSeek, (event) => {
      TrackPlayer.seekTo(event.position).catch((err) => console.log(err));
    });
    const queueEndedSub = TrackPlayer.addEventListener(Event.PlaybackQueueEnded, () => {
      nextRef.current(true);
    });

    return () => {
      remotePlaySub.remove();
      remotePauseSub.remove();
      remoteNextSub.remove();
      remotePrevSub.remove();
      remoteSeekSub.remove();
      queueEndedSub.remove();
    };
  }, [isPlayerReady]);

  const toggleLike = async (track: Track) => {
    const isAlreadyLiked = likedTracks.some((t) => t.id === track.id);
    let newLiked: Track[];

    if (isAlreadyLiked) {
      newLiked = likedTracks.filter((t) => t.id !== track.id);
      setLikedTracks(newLiked);
      setPlaylists((prev) =>
        prev.map((pl) => (pl.id === "p-liked" ? { ...pl, tracks: newLiked } : pl))
      );
      try {
        await supabase
          .from("liked_tracks")
          .delete()
          .eq("user_id", userId)
          .eq("track_id", track.id);
      } catch (err) {
        console.error("Failed to delete liked track in Supabase:", err);
      }
    } else {
      newLiked = [...likedTracks, track];
      setLikedTracks(newLiked);
      setPlaylists((prev) =>
        prev.map((pl) => (pl.id === "p-liked" ? { ...pl, tracks: newLiked } : pl))
      );
      try {
        await supabase
          .from("liked_tracks")
          .upsert({
            user_id: userId,
            track_id: track.id,
            track_metadata: {
              ...track,
              coverUrl: track.artwork,
              audioUrl: track.url,
              durationSec: track.duration
            }
          });
      } catch (err) {
        console.error("Failed to upsert liked track in Supabase:", err);
      }
    }
  };

  const isLiked = (trackId: string) => {
    return likedTracks.some((t) => t.id === trackId);
  };

  // Helper to generate a random UUID locally
  const generateUUID = () => {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };

  const createPlaylist = async (name: string): Promise<string> => {
    const newId = generateUUID();
    const newPlaylist: Playlist = {
      id: newId,
      name,
      tracks: []
    };
    setPlaylists((prev) => [...prev, newPlaylist]);
    try {
      await supabase
        .from("playlists")
        .insert({
          id: newId,
          user_id: userId,
          title: name,
          description: ""
        });
    } catch (err) {
      console.error("Failed to create playlist in Supabase:", err);
    }
    return newId;
  };

  const addTrackToPlaylist = async (playlistId: string, track: Track) => {
    const playlist = playlists.find((pl) => pl.id === playlistId);
    if (!playlist || playlist.tracks.some((t) => t.id === track.id)) return;

    const position = playlist.tracks.length;
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id === playlistId) {
          return { ...pl, tracks: [...pl.tracks, track] };
        }
        return pl;
      })
    );
    try {
      await supabase
        .from("playlist_tracks")
        .insert({
          playlist_id: playlistId,
          track_id: track.id,
          track_metadata: {
            ...track,
            coverUrl: track.artwork,
            audioUrl: track.url,
            durationSec: track.duration
          },
          position
        });
    } catch (err) {
      console.error("Failed to add track to playlist in Supabase:", err);
    }
  };

  const removeTrackFromPlaylist = async (playlistId: string, trackId: string) => {
    if (playlistId === "p-liked") {
      const track = likedTracks.find((t) => t.id === trackId);
      if (track) {
        toggleLike(track);
      }
      return;
    }

    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id === playlistId) {
          return { ...pl, tracks: pl.tracks.filter((t) => t.id !== trackId) };
        }
        return pl;
      })
    );
    try {
      await supabase
        .from("playlist_tracks")
        .delete()
        .eq("playlist_id", playlistId)
        .eq("track_id", trackId);
    } catch (err) {
      console.error("Failed to remove track from playlist in Supabase:", err);
    }
  };

  const toggleFollowArtist = async (artistId: string, artistName: string, artistMetadata: any) => {
    const isFollowing = followedArtists.some((a) => a.id === artistId);
    let newFollowed: FollowedArtist[];

    if (isFollowing) {
      newFollowed = followedArtists.filter((a) => a.id !== artistId);
      setFollowedArtists(newFollowed);
      try {
        await supabase
          .from("followed_artists")
          .delete()
          .eq("user_id", userId)
          .eq("artist_id", artistId);
      } catch (err) {
        console.error("Failed to unfollow artist in Supabase:", err);
      }
    } else {
      const newArtist: FollowedArtist = {
        id: artistId,
        name: artistName,
        metadata: artistMetadata
      };
      newFollowed = [...followedArtists, newArtist];
      setFollowedArtists(newFollowed);
      try {
        await supabase
          .from("followed_artists")
          .insert({
            user_id: userId,
            artist_id: artistId,
            artist_name: artistName,
            artist_metadata: artistMetadata
          });
      } catch (err) {
        console.error("Failed to follow artist in Supabase:", err);
      }
    }
  };

  const isFollowingArtist = (artistId: string) => {
    return followedArtists.some((a) => a.id === artistId);
  };

  const setShuffle = (enabled: boolean) => {
    setShuffleState(enabled);
  };

  const setRepeat = (mode: "off" | "all" | "one") => {
    setRepeatState(mode);
  };

  return (
    <AudioContext.Provider
      value={{
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        isLoading,
        queue,
        likedTracks,
        playlists,
        followedArtists,
        shuffle,
        repeat,
        playTrack,
        togglePlay,
        seek,
        next,
        previous,
        toggleLike,
        isLiked,
        createPlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        toggleFollowArtist,
        isFollowingArtist,
        setShuffle,
        setRepeat,
        volume,
        changeVolume
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (context === undefined) {
    throw new Error("useAudio must be used within an AudioProvider");
  }
  return context;
};
