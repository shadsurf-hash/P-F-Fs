import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { showAppAlert } from "@/components/AppAlert";

function PickerColumn({
  items,
  selected,
  onSelect,
  label,
}: {
  items: string[];
  selected: string;
  onSelect: (val: string) => void;
  label: string;
}) {
  return (
    <View style={styles.dateColumn}>
      <Text style={styles.dateColumnLabel}>{label}</Text>
      <ScrollView
        style={styles.scrollPicker}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {items.map((item) => (
          <Pressable
            key={item}
            onPress={() => onSelect(item)}
            style={[
              styles.pickerItem,
              selected === item && styles.pickerItemActive,
            ]}
          >
            <Text
              style={[
                styles.pickerText,
                selected === item && styles.pickerTextActive,
              ]}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

export default function AgeVerifyScreen() {
  const insets = useSafeAreaInsets();
  const { verifyAge } = useAuth();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [selectedDay, setSelectedDay] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  const days = useMemo(() => {
    return Array.from({ length: 31 }, (_, i) => String(i + 1));
  }, []);

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const result: string[] = [];
    for (let y = currentYear; y >= 1930; y--) {
      result.push(String(y));
    }
    return result;
  }, []);

  const handleVerify = async () => {
    if (!selectedDay || !selectedMonth || !selectedYear) {
      showAppAlert("Required", "Please select your full date of birth");
      return;
    }

    const monthIndex = months.indexOf(selectedMonth);
    const day = parseInt(selectedDay);
    const year = parseInt(selectedYear);

    const maxDaysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    if (day > maxDaysInMonth) {
      showAppAlert("Invalid Date", `${selectedMonth} ${year} only has ${maxDaysInMonth} days. Please correct your selection.`);
      return;
    }

    const birthDate = new Date(year, monthIndex, day);
    const today = new Date();

    if (birthDate > today) {
      showAppAlert("Invalid Date", "Date of birth cannot be in the future.");
      return;
    }

    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 18) {
      showAppAlert(
        "Age Restriction",
        "You must be 18 or older to use Lava Lamp Love. Please come back when you're old enough!"
      );
      return;
    }

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    await verifyAge();
    router.replace("/(tabs)");
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <Pressable
        onPress={() => router.back()}
        style={[styles.backButton, { top: topPad + 8 }]}
      >
        <Ionicons name="chevron-back" size={24} color={Colors.dark.textSecondary} />
      </Pressable>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 60, paddingBottom: bottomPad + 20 },
        ]}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.iconSection}>
          <View style={styles.shieldIcon}>
            <Ionicons name="shield-checkmark" size={40} color={Colors.dark.purpleLight} />
          </View>
        </View>

        <Text style={styles.title}>Age Verification</Text>
        <Text style={styles.subtitle}>
          You must be 18 or older to use Lava Lamp Love. Please confirm your date of birth.
        </Text>

        <View style={styles.dateSection}>
          <Text style={styles.dateLabel}>Date of Birth</Text>

          <View style={styles.dateRow}>
            <PickerColumn
              items={days}
              selected={selectedDay}
              onSelect={setSelectedDay}
              label="Day"
            />
            <PickerColumn
              items={months}
              selected={selectedMonth}
              onSelect={setSelectedMonth}
              label="Month"
            />
            <PickerColumn
              items={years}
              selected={selectedYear}
              onSelect={setSelectedYear}
              label="Year"
            />
          </View>
        </View>

        {selectedDay && selectedMonth && selectedYear ? (
          <View style={styles.selectedDate}>
            <Ionicons name="calendar" size={16} color={Colors.dark.purpleLight} />
            <Text style={styles.selectedDateText}>
              {selectedDay} {selectedMonth} {selectedYear}
            </Text>
          </View>
        ) : null}

        <Pressable
          onPress={handleVerify}
          style={({ pressed }) => [
            styles.verifyButton,
            {
              opacity: selectedDay && selectedMonth && selectedYear ? (pressed ? 0.85 : 1) : 0.4,
            },
          ]}
          disabled={!selectedDay || !selectedMonth || !selectedYear}
        >
          <Ionicons name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.verifyButtonText}>Verify & Continue</Text>
        </Pressable>

        <Text style={styles.legalText}>
          By verifying your age, you confirm that you are legally allowed to use dating and social services in your jurisdiction. Your date of birth is not stored - only the verification status is saved locally.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  backButton: {
    position: "absolute",
    left: 16,
    zIndex: 10,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
  },
  iconSection: {
    alignItems: "center",
    marginBottom: 16,
  },
  shieldIcon: {
    width: 80,
    height: 80,
    borderRadius: 22,
    backgroundColor: "rgba(192, 132, 252, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.2)",
  },
  title: {
    fontSize: 26,
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  dateSection: {
    marginBottom: 16,
  },
  dateLabel: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
    marginBottom: 12,
  },
  dateRow: {
    flexDirection: "row",
    gap: 10,
  },
  dateColumn: {
    flex: 1,
  },
  dateColumnLabel: {
    fontSize: 11,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
    marginBottom: 6,
    textAlign: "center",
  },
  scrollPicker: {
    height: 160,
    borderRadius: 12,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 4,
  },
  pickerItem: {
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  pickerItemActive: {
    backgroundColor: "rgba(192, 132, 252, 0.15)",
  },
  pickerText: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
  },
  pickerTextActive: {
    color: Colors.dark.purpleLight,
    fontFamily: "Poppins_700Bold",
  },
  selectedDate: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.2)",
  },
  selectedDateText: {
    fontSize: 16,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  verifyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.dark.magenta,
    paddingVertical: 16,
    borderRadius: 14,
    marginBottom: 16,
  },
  verifyButtonText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  legalText: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textAlign: "center",
    lineHeight: 16,
  },
});
