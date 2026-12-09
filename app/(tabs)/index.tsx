import SearchBar from "@/components/search-bar";
import StudentDetail from "@/components/student-detail";
import StudentItem from "@/components/student-item";
import { Student } from "@/data/students";
import { api } from "@/services/api";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
// NEW: import the StudentDetail component to show student details when selected
// NEW (Week 5): read the student list from the global context
import { useStudents } from "@/context/students-context";
// NEW (Week 6): custom debounce hook
import { useDebounce } from "@/hooks/use-debounce";

export default function HomeScreen() {
  // State 1: the current search query
  const [query, setQuery] = useState<string>("");
  const { students, isLoading, error } = useStudents();

  // NEW (Week 6): a ref to the search TextInput, so we can focus it from code
  const searchRef = useRef<TextInput>(null);

  // NEW (Week 6): focus the search bar 300ms after mount (lets the tab animation finish)
  useEffect(() => {
    const timer = setTimeout(() => {
      searchRef.current?.focus();
    }, 300);
    return () => clearTimeout(timer);
  }, []); // [] — run once on mount only

  // NEW (Week 6): debounce the query. The filter only runs 300ms after typing stops
  const debouncedQuery = useDebounce(query, 300);

  // NEW: State 2: the currently selected student (null = none selected)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // NEW: Toggle selection: tap same student to select and deselect
  // NEW (Week 6): useCallback. Empty deps are correct: only the stable setter is used
  const handleSelect = useCallback((student: Student) => {
    setSelectedStudent((prev) => (prev?.id === student.id ? null : student));
  }, []);

  // NEW (Week 5): derive the selected student from the global list.
  // If the selected student was removed, this becomes null and the
  // detail panel closes on its own.
  const selected = students.find((s) => s.id === selectedStudent?.id) ?? null;

  // Server-side search: send debouncedQuery as ?q= to GET /students.
  // Trade-offs vs client-side filtering:
  // - Server-side scales to large datasets (only matching records are transferred)
  //   and keeps search logic centralized, at the cost of network latency per query.
  // - Client-side is instant with zero network requests and works offline,
  //   but requires downloading and holding the full dataset in memory.
  const [filtered, setFiltered] = useState<Student[]>(students);

  useEffect(() => {
    let cancelled = false;
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setFiltered(students);
      return;
    }

    api
      .get<Student[]>("/students", { params: { q: trimmed } })
      .then(({ data }) => {
        if (!cancelled) setFiltered(data);
      })
      .catch(() => {
        // Keep current list if search request fails
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, students]);

  // NEW (Week 7): show a spinner while AsyncStorage is loading.
  // This guard sits after every hook, so the hook order never changes.
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#0D9488" />
        <Text style={{ marginTop: 12, color: "#64748B" }}>
          Loading students...
        </Text>
      </View>
    );
  }

  // Error state: the server is unreachable or crashed
  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 24,
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "bold", color: "#EF4444" }}>
          Connection Error
        </Text>
        <Text style={{ color: "#64748B", marginTop: 8, textAlign: "center" }}>
          {error}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.titleBar}>
        <View>
          <Text style={styles.title}>Student Directory</Text>
          <Text style={styles.count}>
            {filtered.length} of {students.length} students
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push("/add-student")}
          activeOpacity={0.8}
        >
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <SearchBar ref={searchRef} value={query} onChangeText={setQuery} />

      {selected && <StudentDetail student={selected} />}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <StudentItem
            student={item}
            onPress={handleSelect}
            isSelected={selected?.id === item.id}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No students found</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F0F4F8",
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: "absolute",
  },
  titleBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#0D1F4E",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  addButton: {
    backgroundColor: "#0D9488",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  count: {
    fontSize: 12,
    color: "#CCFBF1",
  },
  empty: {
    padding: 40,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#94A3B8",
  },
});
