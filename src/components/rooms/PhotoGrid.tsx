import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { FlatList, Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { COLUMNS, groupByLevel, stepLevel, type GridLevel } from "@/components/tabs/grid";
import { buildRows, type Row } from "./gridRows";
import { radius, Skeleton, space, text, useKeeperColors, usePalette, type KeeperId } from "@/design/psst";
import { groupRoom, type RoomGrouping } from "./roomGroups";

export type GridItem = { id: string; title: string; imageUrl: string | null; takenAt: number; sub: string | null; date?: string | null; dateWhat?: string | null };

const GUTTER = space.l;
const GAP = space.m;

// The app sits in a column of at most 560px on the web (WebFrame). Two columns on a phone, three in the desktop column and on a wide native screen.
function useDayCols() {
  const { width } = useWindowDimensions();
  // The web column is 560px wide from 600px up (WebFrame): three columns there, so two rows fit above the fold.
  return process.env.EXPO_OS === "web" ? (width >= 600 ? 3 : 2) : width >= 700 ? 3 : 2;
}

function useCell(cols: number) {
  const { width } = useWindowDimensions();
  return Math.floor((Math.min(width, 560) - GUTTER * 2 - GAP * (cols - 1)) / cols);
}

// A Photos-style library in the design's skin: date lines above each group, and a pinch moves one level (days, months, years).
// It is a virtualized list of rows (a date line, or one row of thumbnails), so only what is near the screen is mounted
// however large the library is. onEndReached asks for the next page; loadingMore shows that one is on its way.
export function PhotoGrid({
  items,
  keeper,
  header,
  onOpen,
  onMove,
  onEndReached,
  loadingMore = false,
  grouping,
  now: nowProp,
}: {
  items: GridItem[];
  keeper: KeeperId;
  header?: React.ReactNode;
  onOpen: (id: string) => void;
  // Unsorted only: shows a Move pill under each title.
  onMove?: (id: string) => void;
  onEndReached?: () => void;
  loadingMore?: boolean;
  // Room pages group by due date or week instead of by day, and do not pinch between levels.
  grouping?: RoomGrouping;
  // The sample clock, when the sample is showing (it is fixed on Nov 15).
  now?: number;
}) {
  const p = usePalette();
  const { deep } = useKeeperColors(keeper);
  const [level, setLevel] = useState<GridLevel>("day");
  const dayCols = useDayCols();
  const cols = level === "day" ? dayCols : COLUMNS[level];
  const cell = useCell(cols);
  const [clock] = useState(() => Date.now());
  const now = nowProp ?? clock;
  const rows = useMemo(
    () => buildRows(grouping ? groupRoom(grouping, items, now) : groupByLevel(items, level, new Date().getTimezoneOffset(), now), cols),
    [items, level, now, cols, grouping],
  );
  const rowGap = GAP;

  // The gesture callback is a worklet on the UI thread, so the decision runs on JS through runOnJS.
  const onPinchEnd = (scale: number) => {
    if (scale > 1.15) setLevel((l) => stepLevel(l, "out"));
    else if (scale < 0.87) setLevel((l) => stepLevel(l, "in"));
  };
  const pinch = Gesture.Pinch().enabled(!grouping).onEnd((e) => {
    runOnJS(onPinchEnd)(e.scale);
  });

  const open = (i: GridItem, children: React.ReactNode) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={i.sub ? `${i.title}, ${i.sub}` : i.title || "Screenshot"}
      onPress={() => onOpen(i.id)}
      style={{ width: cell }}
    >
      {children}
    </Pressable>
  );

  // The card and its Move pill are siblings, so no button is nested in another.
  const renderCell = (i: GridItem) =>
    level === "day" ? (
      <View key={i.id} style={{ width: cell }}>
        {open(
          i,
          <>
            <View style={{ width: cell, height: Math.round((cell * 4) / 3), borderRadius: radius.sm, overflow: "hidden", backgroundColor: p.fill2, borderWidth: 1, borderColor: p.hair }}>
              {i.imageUrl ? (
                <Image source={{ uri: i.imageUrl }} accessibilityLabel="" style={{ width: cell, height: Math.round((cell * 4) / 3) }} contentFit="cover" contentPosition="top" recyclingKey={i.id} />
              ) : (
                <Text numberOfLines={4} style={[text.caption, { color: p.ink, padding: space.s }]}>
                  {i.title}
                </Text>
              )}
            </View>
            <Text style={[text.bodyBold, { color: p.ink, marginTop: space.xs }]} numberOfLines={1}>
              {i.title}
            </Text>
            {i.sub ? (
              <Text numberOfLines={1} style={[text.caption, { color: i.date ? deep : p.ink2 }]}>
                {i.sub}
              </Text>
            ) : null}
          </>,
        )}
        {onMove ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Move ${i.title || "Screenshot"}`}
            onPress={() => onMove(i.id)}
            style={{ height: 32, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: space.m, marginTop: space.xs, borderRadius: radius.pill, backgroundColor: p.fill }}
          >
            <Text style={[text.caption, { color: p.ink, fontWeight: "700" }]}>Move</Text>
          </Pressable>
        ) : null}
      </View>
    ) : (
      <View key={i.id} style={{ width: cell }}>
        {open(
          i,
          <View style={{ width: cell, height: Math.round(cell * 1.7), borderRadius: radius.xs, overflow: "hidden", backgroundColor: p.fill2, borderWidth: 1, borderColor: p.hair }}>
            {i.imageUrl ? <Image source={{ uri: i.imageUrl }} accessibilityLabel="" style={{ width: cell, height: Math.round(cell * 1.7) }} contentFit="cover" recyclingKey={i.id} /> : null}
          </View>,
        )}
      </View>
    );

  const renderRow = ({ item: row }: { item: Row<GridItem> }) =>
    row.type === "header" ? (
      <Text accessibilityRole="header" aria-level={2} style={[text.label, { color: p.ink2, marginTop: space.xxl, marginBottom: space.m }]}>
        {row.label}
      </Text>
    ) : (
      <View style={{ flexDirection: "row", gap: GAP, marginTop: row.first ? 0 : rowGap }}>{row.items.map(renderCell)}</View>
    );

  return (
    <GestureDetector gesture={pinch}>
      <View style={{ flex: 1 }}>
        <FlatList
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={renderRow}
          ListHeaderComponent={header ? <View style={{ gap: space.l }}>{header}</View> : undefined}
          ListFooterComponent={loadingMore ? <Skeleton w={96} h={14} style={{ marginTop: 16, alignSelf: "center" }} /> : undefined}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{ padding: GUTTER, paddingTop: Platform.OS === "ios" ? 8 : 64, paddingBottom: 32 }}
          onEndReached={onEndReached}
          onEndReachedThreshold={1}
          initialNumToRender={6}
          windowSize={7}
        />
      </View>
    </GestureDetector>
  );
}

export function ShotGridSkeleton() {
  const cell = useCell(useDayCols());
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: GAP }}>
      {[0, 1, 2, 3].map((k) => (
        <View key={k} style={{ width: cell, gap: space.s }}>
          <Skeleton w={cell} h={Math.round((cell * 4) / 3)} style={{ borderRadius: radius.sm }} />
          <Skeleton w={cell * 0.7} h={14} />
          <Skeleton w={cell * 0.45} h={12} />
        </View>
      ))}
    </View>
  );
}
