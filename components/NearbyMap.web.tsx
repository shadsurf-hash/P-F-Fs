import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NearbyMapUser } from "@/components/nearby-map-types";

type Props = {
  me: { latitude: number; longitude: number } | null;
  users: NearbyMapUser[];
  denied: boolean;
  onModerate: (user: NearbyMapUser) => void;
};

export default function NearbyMap({ users, denied, onModerate }: Props) {
  return (
    <View style={styles.map}>
      {users.map((user) => (
        <Pressable key={user.userId} onPress={() => onModerate(user)} style={styles.row}>
          <Ionicons name="flame" size={16} color="#ff8c00" />
          <Text style={styles.rowText}>{user.username}</Text>
          {user.isVerified ? <Ionicons name="checkmark-circle" size={14} color="#1d9bf0" /> : null}
          <Text style={styles.rowText}>{user.distance}m</Text>
        </Pressable>
      ))}
      {denied ? <Text style={styles.empty}>Location access is off. Enable it in Settings.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, padding: 16 },
  rowText: { color: "#fff", fontFamily: "Poppins_500Medium" },
  empty: { color: "#ef4444", textAlign: "center", marginTop: 24, fontFamily: "Poppins_500Medium" },
});
