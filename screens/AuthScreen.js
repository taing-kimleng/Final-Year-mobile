import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator
} from "react-native";
import { BLUE, getTheme } from "../constants/hazards";
import { signIn, signUp } from "../utils/appwrite";
import { showAlert } from "../utils/alert";

export default function AuthScreen({
  onAuthSuccess,
  onClose,
  theme = getTheme(false)
}) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!email.trim() || !password.trim() || (isRegister && !name.trim())) {
      showAlert("Missing fields", "Please fill in all required fields.");
      return;
    }

    setLoading(true);
    try {
      const user = isRegister
        ? await signUp(name, email, password)
        : await signIn(email, password);
      onAuthSuccess(user);
    } catch (error) {
      showAlert(
        "Authentication error",
        error && error.message ? error.message : "Could not sign in."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.overlay}>
      <View style={[styles.modal, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, styles.titleSpacing, { color: theme.text }]}>
          {isRegister ? "Create Account" : "Sign In to KHGuard"}
        </Text>

        {isRegister && (
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.inputBg,
                borderColor: theme.border,
                color: theme.text
              }
            ]}
            placeholder="Full name"
            placeholderTextColor={theme.subText}
            value={name}
            onChangeText={setName}
          />
        )}

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.inputBg,
              borderColor: theme.border,
              color: theme.text
            }
          ]}
          placeholder="Email address"
          placeholderTextColor={theme.subText}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.inputBg,
              borderColor: theme.border,
              color: theme.text
            }
          ]}
          placeholder="Password (8+ characters)"
          placeholderTextColor={theme.subText}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.primaryText}>
              {isRegister ? "Create Account" : "Sign In"}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.switchButton}
          onPress={() => setIsRegister(!isRegister)}
        >
          <Text style={styles.switchText}>
            {isRegister
              ? "Already have an account? Sign In"
              : "New user? Create an account"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.guestButton} onPress={onClose}>
          <Text style={[styles.guestText, { color: theme.subText }]}>
            Continue as Guest
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#0008",
    justifyContent: "center",
    padding: 20
  },

  modal: {
    padding: 20,
    borderRadius: 18
  },

  title: {
    fontSize: 21,
    fontWeight: "bold"
  },

  titleSpacing: {
    marginBottom: 16
  },

  input: {
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 14,
    marginBottom: 10
  },

  primaryButton: {
    backgroundColor: BLUE,
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6
  },

  primaryText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14
  },

  switchButton: {
    alignItems: "center",
    marginTop: 14
  },

  switchText: {
    color: BLUE,
    fontSize: 13,
    fontWeight: "600"
  },

  guestButton: {
    alignItems: "center",
    marginTop: 12,
    paddingVertical: 6
  },

  guestText: {
    fontSize: 12
  }
});
