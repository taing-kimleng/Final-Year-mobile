import { Alert, Platform } from "react-native";

// Cross-platform alert that works on Android, iOS, and Web
export function showAlert(title, message) {
  if (Platform.OS === "web") {
    window.alert(title + "\n\n" + message);
    return;
  }
  Alert.alert(title, message);
}
