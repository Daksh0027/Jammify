import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSignIn, useSignUp } from "@clerk/expo/legacy";
import { useSSO } from "@clerk/expo";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

export default function AuthScreen() {
  const { signIn, setActive: setSignInActive, isLoaded: isSignInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: isSignUpLoaded } = useSignUp();
  const { startSSOFlow } = useSSO();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Warm up the browser on Android for smoother OAuth redirect flow
  useEffect(() => {
    if (Platform.OS === "android") {
      void WebBrowser.warmUpAsync();
      return () => {
        void WebBrowser.coolDownAsync();
      };
    }
  }, []);

  const handleGoogleAuth = async () => {
    setError(null);
    setLoading(true);
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: "oauth_google",
        redirectUrl: Linking.createURL("/", { scheme: "jammify" }),
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      }
    } catch (err: any) {
      setError(err.message || err.errors?.[0]?.message || "Google authentication failed.");
    } finally {
      setLoading(false);
    }
  };


  // Sign up email verification states
  const [verificationMode, setVerificationMode] = useState(false);
  const [code, setCode] = useState("");

  const handleAuth = async () => {
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (isSignUp) {
      await handleSignUp();
    } else {
      await handleSignIn();
    }
  };

  const handleSignIn = async () => {
    if (!isSignInLoaded) return;
    setError(null);
    setLoading(true);
    try {
      const result = await signIn.create({
        identifier: email,
        password
      });
      if (result.status === "complete") {
        await setSignInActive({ session: result.createdSessionId });
      } else {
        setError("Sign in incomplete. Please check your credentials.");
      }
    } catch (err: any) {
      setError(err.errors?.[0]?.message || "Failed to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!isSignUpLoaded) return;
    setError(null);
    setLoading(true);
    try {
      await signUp.create({
        emailAddress: email,
        password
      });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setVerificationMode(true);
    } catch (err: any) {
      setError(err.errors?.[0]?.message || "Failed to sign up. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!code) {
      setError("Please enter the verification code.");
      return;
    }
    if (!isSignUpLoaded) return;
    setError(null);
    setLoading(true);
    try {
      const result = await signUp.attemptEmailAddressVerification({
        code
      });
      if (result.status === "complete") {
        await setSignUpActive({ session: result.createdSessionId });
      } else {
        setError("Verification incomplete. Please check the code.");
      }
    } catch (err: any) {
      setError(err.errors?.[0]?.message || "Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={["#121212", "#000000"]} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          {/* Logo / Title */}
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="musical-notes-sharp" size={40} color="#1DB954" />
            </View>
            <Text style={styles.logoText}>Jammify</Text>
            <Text style={styles.logoSub}>Music streaming, synchronized.</Text>
          </View>

          {error && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle-outline" size={20} color="#E91429" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {!verificationMode ? (
            /* Sign In / Sign Up Form */
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>{isSignUp ? "Create Account" : "Welcome Back"}</Text>

              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={20} color="#A7A7A7" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email address"
                  placeholderTextColor="#A7A7A7"
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    setError(null);
                  }}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={20} color="#A7A7A7" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor="#A7A7A7"
                  secureTextEntry={true}
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    setError(null);
                  }}
                  autoCapitalize="none"
                />
              </View>

              <Pressable style={styles.authButton} onPress={handleAuth} disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#000000" />
                ) : (
                  <Text style={styles.authButtonText}>{isSignUp ? "Sign Up" : "Log In"}</Text>
                )}
              </Pressable>

              <View style={styles.dividerContainer}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <Pressable style={styles.googleButton} onPress={handleGoogleAuth} disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <View style={styles.googleButtonContent}>
                    <Ionicons name="logo-google" size={18} color="#FFFFFF" style={styles.googleIcon} />
                    <Text style={styles.googleButtonText}>
                      {isSignUp ? "Sign Up with Google" : "Continue with Google"}
                    </Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                style={styles.toggleContainer}
                onPress={() => {
                  setIsSignUp(!isSignUp);
                  setError(null);
                }}
              >
                <Text style={styles.toggleText}>
                  {isSignUp ? "Already have an account? " : "New to Jammify? "}
                  <Text style={styles.toggleHighlight}>{isSignUp ? "Log In" : "Sign Up Free"}</Text>
                </Text>
              </Pressable>
            </View>
          ) : (
            /* Email Verification Form */
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>Verify Your Email</Text>
              <Text style={styles.verificationSub}>
                We sent a 6-digit code to <Text style={styles.boldText}>{email}</Text>. Please enter it below.
              </Text>

              <View style={styles.inputContainer}>
                <Ionicons name="key-outline" size={20} color="#A7A7A7" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Verification code"
                  placeholderTextColor="#A7A7A7"
                  keyboardType="number-pad"
                  value={code}
                  onChangeText={(val) => {
                    setCode(val);
                    setError(null);
                  }}
                  maxLength={6}
                />
              </View>

              <Pressable style={styles.authButton} onPress={handleVerify} disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#000000" />
                ) : (
                  <Text style={styles.authButtonText}>Verify & Continue</Text>
                )}
              </Pressable>

              <Pressable
                style={styles.toggleContainer}
                onPress={() => {
                  setVerificationMode(false);
                  setError(null);
                }}
              >
                <Text style={styles.toggleHighlight}>Back to Sign Up</Text>
              </Pressable>
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  safeArea: {
    flex: 1
  },
  keyboardView: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 40
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(29, 185, 84, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 36,
    fontWeight: "bold",
    letterSpacing: -0.5
  },
  logoSub: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 14,
    marginTop: 5
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(233, 20, 41, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(233, 20, 41, 0.2)",
    borderRadius: 8,
    padding: 12,
    marginBottom: 20
  },
  errorText: {
    color: "#E91429",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 10,
    flex: 1
  },
  formContainer: {
    backgroundColor: "#181818",
    borderRadius: 16,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8
  },
  formTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20
  },
  verificationSub: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20
  },
  boldText: {
    color: "#FFFFFF",
    fontWeight: "bold"
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#282828",
    borderRadius: 8,
    height: 52,
    marginBottom: 16,
    paddingHorizontal: 16
  },
  inputIcon: {
    marginRight: 12
  },
  input: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
    height: "100%"
  },
  authButton: {
    backgroundColor: "#1DB954",
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4
  },
  authButtonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 0.5
  },
  toggleContainer: {
    alignItems: "center",
    marginTop: 20
  },
  toggleText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 13
  },
  toggleHighlight: {
    color: "#1DB954",
    fontWeight: "bold"
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 18
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)"
  },
  dividerText: {
    color: "rgba(255, 255, 255, 0.4)",
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: "600"
  },
  googleButton: {
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 0,
    marginBottom: 5
  },
  googleButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center"
  },
  googleIcon: {
    marginRight: 10
  },
  googleButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    letterSpacing: 0.2
  }
});
