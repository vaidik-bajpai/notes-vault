"use client";

import React, { useState, useEffect } from "react";
import { Folder, Note, UserRole } from "@/types/database";
import { Sidebar } from "@/components/Sidebar";
import { SplitWorkspace } from "@/components/SplitWorkspace";
import { AuthModal } from "@/components/AuthModal";
import { supabase } from "@/lib/supabase/client";

// Starter demo data so user and buddy can test right away
const INITIAL_FOLDERS: Folder[] = [
  {
    id: "f-econ",
    name: "Economics & MPPSC",
    parent_id: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "f-1",
    name: "Engineering Mathematics",
    parent_id: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "f-2",
    name: "General Physics & Mechanics",
    parent_id: null,
    created_at: new Date().toISOString(),
  },
];

const INITIAL_NOTES: Note[] = [
  {
    id: "n-econ-1",
    folder_id: "f-econ",
    title: "Economics 1: Introduction to Economics (Anupam Dwivedi)",
    original_slide_url: "/api/pdf/slides/Economics_1_Class_Notes.pdf",
    original_file_name: "Economics 1 Class Notes.pdf",
    file_size: 4555158,
    extraction_status: "completed",
    content: `# Economics Lecture 1: Introduction to Economics
**Instructor:** Anupam Dwivedi

---

## 1. MPPSC Exam Overview & Syllabus Context
This lecture serves as an introduction to the Economics syllabus for the MPPSC (Madhya Pradesh Public Service Commission) examinations.

### MPPSC Selection Process
The examination is conducted in three stages:
1. **Preliminary Examination (Prelims):** Objective-type screening test.
2. **Main Examination (Mains):** Subjective/Written examination.
3. **Interview:** Personality test.

> **Instructor Annotation:** Candidates must be at least 21 years old and hold a degree from a recognized university (or be in their final year) to be eligible.

### Preliminary Exam Pattern
The Prelims consists of 600 total marks divided into two papers:
* **General Studies (GS-I):** 100 questions | 300 marks | 2 hours (Basis for Cut-off).
* **General Aptitude (GS-II):** 100 questions | 300 marks | 2 hours (Qualifying only).

> **Instructor Annotation:** Economics is primarily covered in **Unit 6** of the GS syllabus, focusing on the Economy of India and Madhya Pradesh.

### Main Exam Structure (Economics Specific)
Economics is part of **General Studies Paper III (Part A)**.
* **Unit 1:** Fundamental aspects of the Indian Economy.
* **Unit 2:** Taxation and Policy Landscape.

**Question Format for GS Paper III:**
| Question Type | Number of Questions | Marks per Question | Word Limit | Total Marks |
| :--- | :---: | :---: | :---: | :---: |
| Very Short Answer | 15 | 02 | 20 words | 30 |
| Short Answer | 10 | 07 | 60 words | 70 |
| Long Answer | 05 | 10 | 200 words | 50 |
| **Total** | **30 Questions** | | | **150 Marks** |

---

## 2. Defining Economics (Etymology)

Economics can be understood through its linguistic roots:

### Sanskrit Root: *Arthashastra*
* **Arth (अर्थ):** Money / Wealth
* **Shastra (शास्त्र):** Study / Science
* **Literal Meaning:** The study related to money.

> **Instructor Annotation:** *Arthashastra* is also the title of a famous book by **Chanakya (Kautilya)** from the Mauryan period. However, that book is primarily focused on **Political Science** and statecraft rather than modern economics.

### Greek Root: *Oikonomia*
The English word "Economics" is derived from the Greek word **Oikonomia**.
* **Oikos:** Household / Family
* **Nomos:** Rules / Management / Study
* **Original Sense:** The proper management of household resources.

---

## 3. The Core Concept of Economics

### The Basic Problem: Scarcity
The fundamental problem of economics arises from the interaction of three factors:
1. **Limited Resources:** Resources like land, money, time, labor, and natural resources are finite.
2. **Unlimited Desires:** Human wants are endless; as soon as one is satisfied, another arises.
3. **Maximum Utilization:** Because resources are limited, we must find the most efficient way to use them to satisfy the maximum number of wants.

> **Instructor Annotation:** This is known as the **Theory of Scarcity**.

### Modern Definition
Economics is the social science that studies human economic activities, the utilization of scarce resources, and the various economic problems related to satisfying unlimited needs and wants.

---

## 4. Influential Definitions in Economics

| Economist | Definition / Perspective |
| :--- | :--- |
| **Adam Smith** | Defined Economics as the **"Science of Money."** |
| **Alfred Marshall** | Defined it as the study of **"Ordinary Business Activity."** |
| **Lionel Robbins** | Focused on **Human Behavior** and the choice between ends and scarce resources with alternative uses. |

---

## 5. The Father of Economics: Adam Smith
* **Identity:** Adam Smith (1723–1790) is recognized as the **Father of Modern Economics**.
* **Major Work:** In **1776**, he published his seminal book, ***"The Wealth of Nations"***.
* **Key Contributions:**
  * Advocated for *laissez-faire* (free market) policies.
  * Created early concepts regarding Gross Domestic Product (GDP).

---

## 6. Economic vs. Non-Economic Activities
According to Alfred Marshall, human activities are divided based on their objective:

### Economic Activities
Activities performed with the objective of earning money or a return.
* **Examples:** Teaching for a salary, working a job, production in a factory.
* **Key Components:** Production, Consumption, Saving, Investment, Exchange, Distribution.

### Non-Economic Activities
Activities performed for social, religious, or personal satisfaction without the expectation of monetary return.
* **Examples:** A mother cooking food at home, helping a brother with studies, charitable donations.

---

## 7. Core Economic Processes

1. **Production:** The creation of goods/services or adding utility to existing resources.
   * *Process:* $Input (Raw Materials/Labor) \\rightarrow Transformation \\rightarrow Output (Product)$
2. **Consumption:** The use of goods and services to satisfy present needs (e.g., eating food, wearing clothes).
3. **Exchange:** Obtaining a good/service in return for something else.
   * **Barter System:** Exchanging one good for another (e.g., wheat for clothes).
   * **Currency Exchange:** Using money for transactions.
4. **Distribution:** The division of produced income among the factors of production.
5. **Saving:** The portion of current income not spent on consumption.
   * **Formula:** $S = I - C$ (where $S$ is Saving, $I$ is Income, and $C$ is Consumption).
6. **Investment:** Putting money into productive assets (machinery, stocks, factories) to earn future profit or increase production capacity.

---

## 8. Branches of Economics: Micro vs. Macro

Economics is categorized based on the scale of the study.

### Macroeconomics (Aggregate)
Studies the economy as a whole or the performance of an entire country.
* **Pioneer:** **John Maynard Keynes** (Book: *The General Theory of Employment, Interest and Money*, 1936).
* **Topics:** National Income, GDP, Inflation, Unemployment, Poverty, International Trade.

### Microeconomics (Individual)
Studies individual economic units like a person, a household, or a specific firm.
* **Topics:** Consumer Behavior, Individual Demand/Supply, Price of a specific commodity, Firm Profit/Loss.

### Comparison Table
| Basis | Microeconomics | Macroeconomics |
| :--- | :--- | :--- |
| **Meaning** | Small / Individual Unit | Large / Aggregate |
| **Unit of Study** | Individual, Household, Firm | Entire Economy / Country |
| **Objective** | To understand behavior of individual units | To understand overall economic performance |
| **Main Topics** | Demand, Supply, Product Pricing | National Income, GDP, Inflation |
| **Example** | Price of a pen; Profit of a specific shop | India's Unemployment Rate; Total National Output |

---

## Key Takeaways & Exam Points

* **Definition Check:** Always remember the Greek root *Oikonomia* (Household Management) and the Sanskrit root *Arthashastra* (Science of Wealth).
* **Father of Economics:** Adam Smith; Book: *The Wealth of Nations* (1776).
* **Father of Macroeconomics:** John Maynard Keynes; Book published in 1936.
* **The Scarcity Principle:** Economics exists only because resources are limited while wants are unlimited.
* **Exam Formula:** Remember the relationship between income, consumption, and saving: $Income - Consumption = Saving$ ($I - C = S$).
* **MPPSC Focus:** Unit 6 focuses on the synergy between the Indian National Economy and the specific economic trends of Madhya Pradesh.
`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "n-1",
    folder_id: "f-1",
    title: "Lecture 03: Eigenvalues & Cayley-Hamilton Theorem",
    original_slide_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    original_file_name: "Maths_Lecture_03_Linear_Algebra.pdf",
    file_size: 1420000,
    extraction_status: "completed",
    content: `# Lecture 03: Eigenvalues & Cayley-Hamilton Theorem

**Executive Summary:**
This lecture covers the determination of eigenvalues, characteristic equations of square matrices, and practical applications of the Cayley-Hamilton Theorem to find matrix inverses and higher powers with reduced computation.

---

## 1. Characteristic Equation & Eigenvalues

For an $n \\times n$ matrix $A$, a non-zero vector $X$ is said to be an **eigenvector** corresponding to an eigenvalue $\\lambda$ if:

$$A X = \\lambda X$$

$$(A - \\lambda I) X = 0$$

For non-trivial solutions ($X \\neq 0$), the characteristic determinant must equal zero:

$$\\det(A - \\lambda I) = 0$$

> 📝 **Instructor's Note / Annotation:**
> *Teacher's handwritten tip on slide 4*: "Notice that the sum of eigenvalues always equals the trace of the matrix, and the product of eigenvalues equals the determinant: $\\sum \\lambda_i = \\text{Tr}(A)$, $\\prod \\lambda_i = \\det(A)$."

---

## 2. Properties of Eigenvalues

| Matrix Type | Eigenvalue Characteristics |
| :--- | :--- |
| **Real Symmetric** | Always real |
| **Skew-Symmetric** | Purely imaginary or zero |
| **Orthogonal** | Unit modulus ($|\\lambda| = 1$) |
| **Triangular / Diagonal** | Main diagonal elements itself |

---

## 3. Cayley-Hamilton Theorem

Every square matrix satisfies its own characteristic equation.

If the characteristic equation is:
$$p(\\lambda) = (-1)^n \\lambda^n + c_{n-1}\\lambda^{n-1} + \\dots + c_0 = 0$$

Then substituting matrix $A$:
$$(-1)^n A^n + c_{n-1}A^{n-1} + \\dots + c_0 I = 0$$

### Finding $A^{-1}$ using Cayley-Hamilton:
Multiply throughout by $A^{-1}$:
$$A^{-1} = -\\frac{1}{c_0} \\left[ (-1)^n A^{n-1} + c_{n-1}A^{n-2} + \\dots + c_1 I \\right]$$

---

## 4. Key Takeaways & Competitive Exam Tips
- Check the trace and determinant first before solving the cubic polynomial for $3 \\times 3$ matrices—options can often be eliminated in under 20 seconds.
- If $A$ is singular, at least one eigenvalue is **zero**.
`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "n-2",
    folder_id: "f-2",
    title: "Lecture 01: Kinematics & Relative Velocity",
    original_slide_url: null,
    original_file_name: null,
    file_size: null,
    extraction_status: "none",
    content: `# Kinematics & Relative Velocity

## Core Equations of Motion (Constant Acceleration)
1. $v = u + at$
2. $s = ut + \\frac{1}{2}at^2$
3. $v^2 = u^2 + 2as$
4. $s_n = u + \\frac{a}{2}(2n - 1)$

## Relative Velocity in 2D
$$\\vec{v}_{AB} = \\vec{v}_A - \\vec{v}_B$$

*Shortest distance of approach formula*:
$$d_{\\min} = \\frac{|\\vec{r}_{BA} \\times \\vec{v}_{BA}|}{|\\vec{v}_{BA}|}$$
`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export default function Home() {
  const [folders, setFolders] = useState<Folder[]>(INITIAL_FOLDERS);
  const [notes, setNotes] = useState<Note[]>(INITIAL_NOTES);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>("n-econ-1");

  // User auth state: defaults to admin for owner, can toggle to viewer for buddy
  const [userRole, setUserRole] = useState<UserRole>("admin");
  const [userEmail, setUserEmail] = useState<string>("admin@examvault.study");
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Sidebar resizable & toggle state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(300);
  const [isSidebarDragging, setIsSidebarDragging] = useState(false);

  // Upload & Extraction state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isExtracting, setIsExtracting] = useState(false);

  // Handle sidebar dragging with requestAnimationFrame
  useEffect(() => {
    let animationFrameId: number | null = null;

    const handleMouseMove = (e: MouseEvent) => {
      if (!isSidebarDragging) return;

      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        // Clamp between 200px and 520px
        const newWidth = Math.min(Math.max(e.clientX, 200), 520);
        setSidebarWidth(newWidth);
      });
    };

    const handleMouseUp = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      setIsSidebarDragging(false);
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };

    if (isSidebarDragging) {
      window.addEventListener("mousemove", handleMouseMove, { passive: true });
      window.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isSidebarDragging]);

  // Load from Supabase on start if configured
  useEffect(() => {
    async function loadInitialData() {
      try {
        const { data: dbFolders } = await supabase.from("folders").select("*");
        if (dbFolders && dbFolders.length > 0) {
          setFolders(dbFolders);
        }

        const { data: dbNotes } = await supabase.from("notes").select("*").order("created_at", { ascending: false });
        if (dbNotes && dbNotes.length > 0) {
          setNotes(dbNotes);
          setSelectedNoteId(dbNotes[0].id);
        }

        // Check active user
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user) {
          setUserEmail(authData.user.email || "user@examvault.study");
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", authData.user.id)
            .single();
          if (profile?.role) {
            setUserRole(profile.role as UserRole);
          }
        }
      } catch (err) {
        // Falls back to local state
      }
    }
    loadInitialData();
  }, []);

  const activeNote = notes.find((n) => n.id === selectedNoteId) || null;

  // Folder actions
  const handleCreateFolder = async (name: string) => {
    const newFolder: Folder = {
      id: "f-" + Date.now(),
      name,
      parent_id: null,
      created_at: new Date().toISOString(),
    };

    setFolders((prev) => [...prev, newFolder]);
    setSelectedFolderId(newFolder.id);

    try {
      await supabase.from("folders").insert([{ name }]);
    } catch {}
  };

  const handleDeleteFolder = async (id: string) => {
    setFolders((prev) => prev.filter((f) => f.id !== id));
    setNotes((prev) => prev.filter((n) => n.folder_id !== id));
    if (selectedFolderId === id) setSelectedFolderId(null);

    try {
      await supabase.from("folders").delete().eq("id", id);
    } catch {}
  };

  // Note actions
  const handleCreateBlankNote = async (folderId: string | null) => {
    const newNote: Note = {
      id: "n-" + Date.now(),
      folder_id: folderId,
      title: "Untitled Lecture Note",
      content: "# Untitled Note\n\nType your notes here...",
      original_slide_url: null,
      original_file_name: null,
      file_size: null,
      extraction_status: "none",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setNotes((prev) => [newNote, ...prev]);
    setSelectedNoteId(newNote.id);

    try {
      await supabase.from("notes").insert([
        {
          title: newNote.title,
          folder_id: folderId,
          content: newNote.content,
        },
      ]);
    } catch {}
  };

  // Upload lecture slide directly to Cloudflare R2 (with automatic server-side fallback if browser CORS is blocked)
  const handleUploadSlide = async (file: File, folderId: string | null) => {
    setIsUploading(true);
    setUploadProgress(15);

    let uploadedKey = "";
    let uploadedViewUrl = "";

    try {
      // Step 1: Try direct presigned PUT
      try {
        const res = await fetch("/api/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name, fileType: file.type }),
        });

        if (!res.ok) throw new Error("Could not get presigned upload URL");

        const { uploadUrl, fileKey, viewUrl } = await res.json();
        setUploadProgress(40);

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", uploadUrl);
          xhr.setRequestHeader("Content-Type", file.type || "application/pdf");

          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const percent = Math.round((e.loaded / e.total) * 45) + 40;
              setUploadProgress(percent);
            }
          };

          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve();
            } else {
              reject(new Error(`Direct R2 upload failed with status ${xhr.status}`));
            }
          };

          xhr.onerror = () => reject(new Error("CORS or network error on direct R2 upload"));
          xhr.send(file);
        });

        uploadedKey = fileKey;
        uploadedViewUrl = viewUrl;
      } catch (directErr) {
        console.warn("Direct R2 upload encountered CORS/network error. Switching to server-side R2 upload fallback...", directErr);
        setUploadProgress(50);

        // Fallback: upload file via server API route (bypasses browser CORS completely)
        const formData = new FormData();
        formData.append("file", file);

        const fallbackRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!fallbackRes.ok) {
          const errData = await fallbackRes.json().catch(() => ({}));
          throw new Error(errData.error || "Server upload to R2 failed");
        }

        const data = await fallbackRes.json();
        uploadedKey = data.fileKey;
        uploadedViewUrl = data.viewUrl;
      }

      setUploadProgress(90);

      // Step 2: Create Note record
      const cleanTitle = file.name.replace(/\.pdf$/i, "").replace(/[-_]/g, " ");
      const tempNoteId = "n-" + Date.now();

      const newNote: Note = {
        id: tempNoteId,
        folder_id: folderId,
        title: cleanTitle,
        content: `> ⏳ **Extracting English notes from lecture slides using Gemini 1.5 Flash...**\n> Translating Hindi explanations, converting formulas to LaTeX, and parsing handwritten annotations. This takes 10-30 seconds.`,
        original_slide_url: uploadedViewUrl,
        original_file_name: file.name,
        file_size: file.size,
        extraction_status: "processing",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setNotes((prev) => [newNote, ...prev]);
      setSelectedNoteId(tempNoteId);
      setIsUploading(false);
      setUploadProgress(100);

      // Step 3: Trigger Gemini extraction in background
      setIsExtracting(true);
      fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noteId: tempNoteId,
          fileKey: uploadedKey,
          fileName: file.name,
        }),
      })
        .then(async (r) => {
          const data = await r.json();
          if (!r.ok || data.error) {
            throw new Error(data.error || "Extraction failed");
          }
          return data;
        })
        .then((data) => {
          if (data?.note?.content) {
            setNotes((prev) =>
              prev.map((n) =>
                n.id === tempNoteId
                  ? {
                      ...n,
                      content: data.note.content,
                      extraction_status: "completed",
                      updated_at: new Date().toISOString(),
                    }
                  : n
              )
            );
          }
        })
        .catch((err) => {
          console.error("AI extraction error:", err);
          setNotes((prev) =>
            prev.map((n) =>
              n.id === tempNoteId
                ? {
                    ...n,
                    content: `> ⚠️ **Gemini Extraction Failed**: ${err.message}\n\n*Please ensure your GEMINI_API_KEY in .env.local is a valid Google AI Studio key (starts with 'AIzaSy...'). You can still manually type your notes in the editor.*`,
                    extraction_status: "failed",
                    updated_at: new Date().toISOString(),
                  }
                : n
            )
          );
        })
        .finally(() => {
          setIsExtracting(false);
        });
    } catch (err: any) {
      console.error("Upload error:", err);
      alert(`Upload failed: ${err.message}`);
      setIsUploading(false);
    }
  };

  // Re-trigger extraction manually
  const handleTriggerExtraction = async (noteId: string) => {
    const note = notes.find((n) => n.id === noteId);
    if (!note || !note.original_slide_url) return;

    setIsExtracting(true);
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, extraction_status: "processing" } : n
      )
    );

    try {
      // Derive fileKey from URL
      let fileKey = "slides/slide.pdf";
      if (note.original_slide_url.includes("/slides/")) {
        const parts = note.original_slide_url.split("/slides/");
        const keyPart = parts[1].split("?")[0];
        fileKey = `slides/${keyPart}`;
      } else if (note.original_file_name) {
        fileKey = `slides/${note.original_file_name}`;
      }

      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noteId,
          fileKey,
          fileName: note.original_file_name,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to extract content");
      }

      if (data?.note?.content) {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  content: data.note.content,
                  extraction_status: "completed",
                  updated_at: new Date().toISOString(),
                }
              : n
          )
        );
      }
    } catch (err: any) {
      console.error("Extraction error:", err);
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId
            ? {
                ...n,
                content: `> ⚠️ **Gemini Extraction Failed**: ${err.message}\n\n*Please ensure your GEMINI_API_KEY in .env.local is a valid Google AI Studio key (starts with 'AIzaSy...').*`,
                extraction_status: "failed",
                updated_at: new Date().toISOString(),
              }
            : n
        )
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleUpdateNote = async (updated: Partial<Note>) => {
    if (!selectedNoteId) return;

    setNotes((prev) =>
      prev.map((n) =>
        n.id === selectedNoteId
          ? { ...n, ...updated, updated_at: new Date().toISOString() }
          : n
      )
    );

    try {
      await supabase
        .from("notes")
        .update({
          ...updated,
          updated_at: new Date().toISOString(),
        })
        .eq("id", selectedNoteId);
    } catch {}
  };

  const handleDeleteNote = async (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (selectedNoteId === id) {
      const remaining = notes.filter((n) => n.id !== id);
      setSelectedNoteId(remaining.length > 0 ? remaining[0].id : null);
    }

    try {
      await supabase.from("notes").delete().eq("id", id);
    } catch {}
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 font-sans relative">
      {/* Full-screen drag overlay shield: Prevents any iframe from stealing mouseup during sidebar resize */}
      {isSidebarDragging && (
        <div className="fixed inset-0 z-50 cursor-col-resize select-none pointer-events-auto bg-transparent" />
      )}

      {/* Left Sidebar (Collapsible & Resizable) */}
      {isSidebarOpen && (
        <>
          <Sidebar
            folders={folders}
            notes={notes}
            selectedFolderId={selectedFolderId}
            selectedNoteId={selectedNoteId}
            onSelectFolder={setSelectedFolderId}
            onSelectNote={setSelectedNoteId}
            onCreateFolder={handleCreateFolder}
            onDeleteFolder={handleDeleteFolder}
            onCreateBlankNote={handleCreateBlankNote}
            onUploadSlide={handleUploadSlide}
            onDeleteNote={handleDeleteNote}
            userRole={userRole}
            userEmail={userEmail}
            onOpenAuth={() => setIsAuthOpen(true)}
            onSignOut={() => {
              supabase.auth.signOut();
              setUserRole("viewer");
              setUserEmail("guest@examvault.study");
            }}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            width={sidebarWidth}
            onToggleCollapse={() => setIsSidebarOpen(false)}
          />

          {/* Draggable Divider between Sidebar and Workspace */}
          <div
            onMouseDown={(e) => {
              e.preventDefault();
              setIsSidebarDragging(true);
            }}
            onDoubleClick={() => setSidebarWidth(300)}
            className={`w-1.5 bg-slate-200/80 hover:bg-blue-400 transition-colors cursor-col-resize shrink-0 z-20 group relative ${
              isSidebarDragging ? "bg-blue-500" : ""
            }`}
            title="Drag to resize sidebar (Double click to reset to 300px)"
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 h-8 bg-slate-400 group-hover:bg-white rounded-full opacity-60 group-hover:opacity-100" />
          </div>
        </>
      )}

      {/* Main Dual-Pane Workspace */}
      <SplitWorkspace
        note={activeNote}
        isAdmin={userRole === "admin"}
        onUpdateNote={handleUpdateNote}
        onTriggerExtraction={handleTriggerExtraction}
        isExtracting={isExtracting}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(true)}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        currentRole={userRole}
        currentEmail={userEmail}
        onRoleChange={(role, email) => {
          setUserRole(role);
          setUserEmail(email);
        }}
      />
    </div>
  );
}
