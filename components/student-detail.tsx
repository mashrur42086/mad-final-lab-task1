// components/student-detail.tsx

import { useEffect, useState } from "react";
import {
    Alert,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { useStudents } from "../context/students-context";
import { Student } from "../data/students";
import { showAlert } from "../services/alert";
import { api } from "../services/api";

interface StudentDetailProps {
  student: Student;
}

export default function StudentDetail({ student }: StudentDetailProps) {
  // Week 5: dispatch is available from the global context
  const { dispatch } = useStudents();
  const [detail, setDetail] = useState<Student>(student);
  const [isEditing, setIsEditing] = useState(false);
  const [bioDraft, setBioDraft] = useState(student.bio);
  const [isSaving, setIsSaving] = useState(false);

  // Refetch the student from the server when the detail card opens
  useEffect(() => {
    let cancelled = false;
    setDetail(student);
    setBioDraft(student.bio);
    setIsEditing(false);

    api
      .get<Student>(`/students/${student.id}`)
      .then(({ data }) => {
        if (cancelled) return;
        setDetail(data);
        setBioDraft(data.bio);
        dispatch({ type: "UPDATE_STUDENT", payload: data });
      })
      .catch(() => {
        // Keep displaying the prop data if the refetch fails
      });

    return () => {
      cancelled = true;
    };
  }, [student.id]);

  const handleSaveBio = async () => {
    setIsSaving(true);
    try {
      const { data } = await api.patch<Student>(`/students/${student.id}`, {
        bio: bioDraft.trim(),
      });
      setDetail(data);
      dispatch({ type: "UPDATE_STUDENT", payload: data });
      setIsEditing(false);
    } catch {
      showAlert("Error", "Could not update bio. Is the server running?");
    } finally {
      setIsSaving(false);
    }
  };

  const removeStudent = async () => {
    try {
      await api.delete(`/students/${student.id}`);
      // Only remove from context after the server confirms
      dispatch({ type: "REMOVE_STUDENT", payload: student.id });
    } catch {
      showAlert("Error", "Could not remove student. Is the server running?");
    }
  };

  // Ask for confirmation, then remove the student from the global list.
  // Alert.alert does nothing in the web browser, so on web we use the
  // browser's own confirm dialog instead.
  const handleRemove = () => {
    const message = `Remove ${student.name} from the directory?`;

    if (Platform.OS === "web") {
      if (window.confirm(message)) {
        removeStudent();
      }
      return;
    }

    Alert.alert("Remove Student", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: removeStudent },
    ]);
  };

  return (
    <View style={styles.card}>
      {/* Header row: name + department */}
      <Text style={styles.name}>{detail.name}</Text>
      <Text style={styles.department}>{detail.department}</Text>
      <Text style={styles.idBadge}>ID: {detail.studentId}</Text>

      <View style={styles.divider} />

      {/* Bio */}
      <View style={styles.bioHeader}>
        <Text style={styles.sectionLabel}>About</Text>
        {!isEditing && (
          <Pressable
            onPress={() => {
              setBioDraft(detail.bio);
              setIsEditing(true);
            }}
          >
            <Text style={styles.editBioLink}>Edit Bio</Text>
          </Pressable>
        )}
      </View>

      {isEditing ? (
        <View style={styles.editContainer}>
          <TextInput
            style={styles.bioInput}
            value={bioDraft}
            onChangeText={setBioDraft}
            multiline
            placeholder="Enter bio..."
          />
          <View style={styles.editActions}>
            <Pressable
              style={styles.cancelButton}
              onPress={() => {
                setBioDraft(detail.bio);
                setIsEditing(false);
              }}
              disabled={isSaving}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={styles.saveButton}
              onPress={handleSaveBio}
              disabled={isSaving}
            >
              <Text style={styles.saveText}>
                {isSaving ? "Saving..." : "Save"}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Text style={styles.bio}>{detail.bio}</Text>
      )}

      {/* Skills */}
      <Text style={styles.sectionLabel}>Skills</Text>
      <View style={styles.skillsRow}>
        {detail.skills.map((skill, index) => (
          <View key={index} style={styles.skillBadge}>
            <Text style={styles.skillText}>{skill}</Text>
          </View>
        ))}
      </View>

      {/* Week 5: remove this student from the directory */}
      <Pressable style={styles.removeButton} onPress={handleRemove}>
        <Text style={styles.removeText}>Remove from Directory</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    margin: 12,
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  name: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0D1F4E",
    marginBottom: 2,
  },
  department: {
    fontSize: 13,
    color: "#0D9488",
    marginBottom: 6,
  },
  idBadge: {
    fontSize: 11,
    color: "#0D9488",
    backgroundColor: "#E1F5EE",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 14,
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  bio: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 20,
    marginBottom: 14,
  },
  skillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  skillBadge: {
    backgroundColor: "#EFF6FF",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  skillText: {
    fontSize: 12,
    color: "#1D4ED8",
    fontWeight: "500",
  },
  removeButton: {
    marginTop: 16,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#EF4444",
  },
  removeText: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "600",
  },
  bioHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  editBioLink: {
    fontSize: 12,
    fontWeight: "600",
    color: "#0D9488",
  },
  editContainer: {
    marginBottom: 14,
  },
  bioInput: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: "#0F172A",
    backgroundColor: "#F8FAFC",
    minHeight: 72,
    textAlignVertical: "top",
  },
  editActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 8,
  },
  cancelButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  cancelText: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
  saveButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#0D9488",
  },
  saveText: {
    fontSize: 12,
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
