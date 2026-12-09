import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import type { NearbyMapUser } from "@/components/nearby-map-types";

export type { NearbyMapUser };

type Props = {
  me: { latitude: number; longitude: number } | null;
  users: NearbyMapUser[];
  denied: boolean;
  onModerate: (user: NearbyMapUser) => void;
};

function PeopleList({ users, denied, onModerate }: Omit<Props, "me">) {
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

export default function NearbyMap({ me, users, denied, onModerate }: Props) {
  if (!me) return <PeopleList users={users} denied={denied} onModerate={onModerate} />;
  return (
    <MapView style={styles.map} initialRegion={{ ...me, latitudeDelta: 0.05, longitudeDelta: 0.05 }}>
      {users.map((user) => (
        <Marker key={user.userId} coordinate={{ latitude: user.lat, longitude: user.lng }} onPress={() => onModerate(user)}>
          <View style={styles.lamp}>
            <Ionicons name="flame" size={18} color="#ff8c00" />
            {user.isVerified ? <Ionicons name="checkmark-circle" size={12} color="#1d9bf0" /> : null}
          </View>
        </Marker>
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  lamp: { alignItems: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 8, padding: 16 },
  rowText: { color: "#fff", fontFamily: "Poppins_500Medium" },
  empty: { color: "#ef4444", textAlign: "center", marginTop: 24, fontFamily: "Poppins_500Medium" },
});
