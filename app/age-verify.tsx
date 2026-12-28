import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  type ScrollViewInstance,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { showAppAlert } from "@/components/AppAlert";

const PICKER_ITEM_HEIGHT = 36;
const PICKER_VISIBLE_ROWS = 5;
const TYPICAL_ADULT_AGE = 25;
const PICKER_FADE = "#1a0a2e";

function PickerColumn({
  items,
  selected,
  onSelect,
  label,
  initialItem,
  testID,
}: {
  items: string[];
  selected: string;
  onSelect: (val: string) => void;
  label: string;
  initialItem?: string;
  testID: string;
}) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const didInitialScroll = useRef(false);

  const scrollToItem = (item: string) => {
    const index = items.indexOf(item);
    if (index < 0) return;
    const offset = Math.max(0, index * PICKER_ITEM_HEIGHT - PICKER_ITEM_HEIGHT);
    scrollRef.current?.scrollTo({ y: offset, animated: false });
  };

  const revealScrollCue = () => {
    scrollRef.current?.flashScrollIndicators();
  };

  useEffect(() => {
    const timer = setTimeout(revealScrollCue, 350);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.dateColumn}>
      <Text style={styles.dateColumnLabel}>{label}</Text>
      <View style={styles.scrollPicker} testID={testID}>
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator
          indicatorStyle="white"
          persistentScrollbar
          nestedScrollEnabled
          onContentSizeChange={() => {
            if (didInitialScroll.current) return;
            const target = selected || initialItem;
            if (target) scrollToItem(target);
            didInitialScroll.current = true;
            revealScrollCue();
          }}
        >
          {items.map((item) => (
            <Pressable
              key={item}
              testID={`${testID}-${item}`}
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
        <LinearGradient
          pointerEvents="none"
          colors={[PICKER_FADE, "transparent"]}
          style={styles.pickerFadeTop}
        />
        <LinearGradient
          pointerEvents="none"
          colors={["transparent", PICKER_FADE]}
          style={styles.pickerFadeBottom}
        />
      </View>
    </View>
  );
}

export default function AgeVerifyScreen() {
  const insets = useSafeAreaInsets();
  const { verifyAge, logout } = useAuth();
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

  const currentYear = new Date().getFullYear();
  const typicalAdultYear = String(currentYear - TYPICAL_ADULT_AGE);

  const years = useMemo(() => {
    const result: string[] = [];
    for (let y = currentYear; y >= 1930; y--) {
      result.push(String(y));
    }
    return result;
  }, [currentYear]);

  const canSubmit = Boolean(selectedDay && selectedMonth && selectedYear);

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
        onPress={() => {
          logout().finally(() => router.replace("/"));
        }}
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
          <Text style={styles.dateHint}>Scroll each column to choose day, month, and year.</Text>

          <View style={styles.dateRow}>
            <PickerColumn
              items={days}
              selected={selectedDay}
              onSelect={setSelectedDay}
              label="Day"
              testID="age-day-picker"
            />
            <PickerColumn
              items={months}
              selected={selectedMonth}
              onSelect={setSelectedMonth}
              label="Month"
              testID="age-month-picker"
            />
            <PickerColumn
              items={years}
              selected={selectedYear}
              onSelect={setSelectedYear}
              label="Year"
              initialItem={typicalAdultYear}
              testID="age-year-picker"
            />
          </View>
        </View>

        <View style={styles.selectedDate} testID="age-selected-date">
          <Ionicons name="calendar-outline" size={16} color={Colors.dark.textSecondary} />
          <Text style={styles.selectedDateText}>
            {canSubmit
              ? `${selectedDay} ${selectedMonth} ${selectedYear}`
              : "No date selected yet"}
          </Text>
        </View>

        <Pressable
          testID="age-verify-submit"
          onPress={handleVerify}
          style={({ pressed }) => [
            styles.verifyButton,
            !canSubmit && styles.verifyButtonDisabled,
            canSubmit && pressed ? { opacity: 0.85 } : null,
          ]}
          disabled={!canSubmit}
        >
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={canSubmit ? "#fff" : "rgba(255,255,255,0.88)"}
          />
          <Text style={[styles.verifyButtonText, !canSubmit && styles.verifyButtonTextDisabled]}>
            Verify & Continue
          </Text>
        </Pressable>

        {!canSubmit ? (
          <Text style={styles.submitHint}>Choose day, month, and year to enable Verify & Continue.</Text>
        ) : null}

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
    marginBottom: 4,
  },
  dateHint: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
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
    height: PICKER_ITEM_HEIGHT * PICKER_VISIBLE_ROWS,
    borderRadius: 12,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
    overflow: "hidden",
  },
  pickerFadeTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 28,
  },
  pickerFadeBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 28,
  },
  pickerItem: {
    height: PICKER_ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerItemActive: {
    backgroundColor: "rgba(192, 132, 252, 0.18)",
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
    paddingVertical: 8,
    marginBottom: 16,
  },
  selectedDateText: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
  },
  verifyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.dark.magenta,
    paddingVertical: 16,
    borderRadius: 14,
    marginBottom: 10,
  },
  verifyButtonDisabled: {
    backgroundColor: "#4a2d6b",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.28)",
  },
  verifyButtonText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  verifyButtonTextDisabled: {
    color: "rgba(255, 255, 255, 0.9)",
  },
  submitHint: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    marginBottom: 16,
  },
  legalText: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textAlign: "center",
    lineHeight: 16,
  },
});
