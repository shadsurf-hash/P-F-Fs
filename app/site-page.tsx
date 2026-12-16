import React, { useMemo } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { sitePages } from "@/lib/site-pages";

type Block =
  | { kind: "h1" | "h2" | "h3" | "p" | "li"; text: string }
  | { kind: "a"; text: string; href: string };

function decode(value: string) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&copy;/g, "©");
}

function textOf(inner: string) {
  return decode(inner.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
}

function blocksFromHtml(html: string): Block[] {
  const source = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<a[^>]*class="back-link"[\s\S]*?<\/a>/gi, "");
  const pattern = /<(h1|h2|h3|p|li|a)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  const blocks: Block[] = [];
  let match = pattern.exec(source);
  while (match) {
    const tag = match[1].toLowerCase();
    const attrs = match[2];
    const text = textOf(match[3]);
    if (text) {
      if (tag === "a") {
        const href = /href="([^"]+)"/i.exec(attrs)?.[1] ?? "";
        if (href && href !== "/") blocks.push({ kind: "a", text, href });
      } else {
        blocks.push({ kind: tag as "h1" | "h2" | "h3" | "p" | "li", text });
      }
    }
    match = pattern.exec(source);
  }
  return blocks;
}

function RichText({ text, style }: { text: string; style: object }) {
  const parts = text.split(/(https?:\/\/[^\s]+|[\w.+-]+@[\w.-]+\.\w+)/g);
  return (
    <Text style={style}>
      {parts.map((part, index) => {
        if (part.includes("@") && part.includes(".")) {
          return (
            <Text key={index} style={styles.link} onPress={() => Linking.openURL(`mailto:${part}`)}>
              {part}
            </Text>
          );
        }
        if (part.startsWith("http")) {
          return (
            <Text key={index} style={styles.link} onPress={() => Linking.openURL(part)}>
              {part}
            </Text>
          );
        }
        return part;
      })}
    </Text>
  );
}

export default function SitePageScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ path?: string }>();
  const path = typeof params.path === "string" ? params.path : "/privacy-policy";
  const blocks = useMemo(() => blocksFromHtml(sitePages[path] ?? ""), [path]);

  const openHref = (href: string) => {
    if (href.startsWith("mailto:") || href.startsWith("http")) {
      Linking.openURL(href);
      return;
    }
    if (sitePages[href]) router.setParams({ path: href });
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 59) }]}>
      <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
        <Ionicons name="chevron-back" size={28} color="#fff" />
      </Pressable>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 32 }}>
        {blocks.length === 0 ? <Text style={styles.p}>This page is not available.</Text> : null}
        {blocks.map((block, index) => {
          if (block.kind === "h1") return <Text key={index} style={styles.h1}>{block.text}</Text>;
          if (block.kind === "h2") return <Text key={index} style={styles.h2}>{block.text}</Text>;
          if (block.kind === "h3") return <Text key={index} style={styles.h3}>{block.text}</Text>;
          if (block.kind === "li") return <RichText key={index} text={`•  ${block.text}`} style={styles.li} />;
          if (block.kind === "a") {
            return (
              <Pressable key={index} onPress={() => openHref(block.href)}>
                <Text style={styles.linkButton}>{block.text}</Text>
              </Pressable>
            );
          }
          return <RichText key={index} text={block.text} style={styles.p} />;
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  backBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: 8 },
  h1: { color: Colors.dark.purpleLight, fontFamily: "Poppins_800ExtraBold", fontSize: 28, marginBottom: 8 },
  h2: { color: "#a78bfa", fontFamily: "Poppins_700Bold", fontSize: 20, marginTop: 24, marginBottom: 8 },
  h3: { color: Colors.dark.purpleLight, fontFamily: "Poppins_600SemiBold", fontSize: 16, marginTop: 14, marginBottom: 4 },
  p: { color: "#c4b5d0", fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 24, marginBottom: 12 },
  li: { color: "#c4b5d0", fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 24, marginBottom: 6, paddingLeft: 8 },
  link: { color: "#22d3ee" },
  linkButton: { color: "#22d3ee", fontFamily: "Poppins_600SemiBold", fontSize: 15, marginBottom: 12 },
});
