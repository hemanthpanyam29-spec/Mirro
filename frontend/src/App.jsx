import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { useState, useRef, useEffect } from "react";
import "./App.css";
function App() {
  const API_ROOT = "http://localhost:8082/api";
const API = `${API_ROOT}/boards`;
  const [session, setSession] = useState(() => {
  try {
    return JSON.parse(
      localStorage.getItem("mirro-eval-session")
    );
  } catch {
    return null;
  }
});
const [sessionError, setSessionError] = useState("");
const BOARD_ID = session?.board_id;
const TOKEN = session?.owner_token;
  const canvasDrag = useRef(null);
  const groupDrag = useRef(null);
  const shapeResize = useRef(null);
  const frameDrag = useRef(null);
  const frameResize = useRef(null);
  const connectorDrag = useRef(null);
  const ydocRef = useRef(null);
  const providerRef = useRef(null);
  const objectsMapRef = useRef(null);
  const pendingDbObjectsRef = useRef(null);
  const [canvasPosition, setCanvasPosition] = useState({
    x: 0,
    y: 0,
  });
  const [zoom, setZoom] = useState(1);
  const [notes, setNotes] = useState([]);
  const [shapes, setShapes] = useState([]);
  const [frames, setFrames] = useState([]);
  const [connectors, setConnectors] = useState([]);
  const [shapeType, setShapeType] = useState("rect");
  const [selectedId, setSelectedId] = useState(null);
  const [selectedShapeId, setSelectedShapeId] = useState(null);
  const [selectedConnectorId, setSelectedConnectorId] = useState(null);
  const [selectedFrameId, setSelectedFrameId] = useState(null);
  const [selectedObjects, setSelectedObjects] = useState([]);
  const [connectorMode, setConnectorMode] = useState(false);
  const [connectorStart, setConnectorStart] = useState(null);
  const [connectorPreview, setConnectorPreview] = useState(null);
  const [editingFrameId, setEditingFrameId] = useState(null);
  const [frameTitleInput, setFrameTitleInput] = useState("");
useEffect(() => {
  if (session?.board_id && session?.owner_token) return;
  let cancelled = false;
  async function createSession() {
    try {
      const response = await fetch(
        `${API_ROOT}/eval/session`,
        { method: "POST" }
      );
      if (!response.ok) {
        throw new Error(`Session error: ${response.status}`);
      }
      const data = await response.json();
      if (
        !data.board_id ||
        !data.owner_token ||
        !data.editor_token ||
        !data.commenter_token ||
        !data.viewer_token
      ) {
        throw new Error("Invalid session response");
      }
      if (cancelled) return;
      localStorage.setItem(
        "mirro-eval-session",
        JSON.stringify(data)
      );
      setSession(data);
      setSessionError("");
    } catch (error) {
      console.error("Session creation error:", error);
      if (!cancelled) setSessionError(error.message);
    }
  }
  createSession();
  return () => {
    cancelled = true;
  };
}, []);
  async function saveObjectToDatabase(object) {
    const response = await fetch(`${API}/${BOARD_ID}/objects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
      body: JSON.stringify(object),
    });
    if (!response.ok) {
      throw new Error(await response.text());
    }
    return response.json();
  }
  async function updateObjectInDatabase(id, updates) {
    const response = await fetch(
      `${API}/${BOARD_ID}/objects/${id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${TOKEN}`,
        },
        body: JSON.stringify(updates),
      }
    );
    if (!response.ok) {
      throw new Error(await response.text());
    }
    return response;
  }
  async function deleteNoteFromDatabase(id) {
    try {
      const response = await fetch(
        `${API}/${BOARD_ID}/objects/${id}`,
        {
          method: "DELETE",
          headers: {
  Authorization: `Bearer ${TOKEN}`,
},
        }
      );
      if (!response.ok) {
        throw new Error("Failed to delete object");
      }
      console.log("Deleted from database:", id);
    } catch (error) {
      console.error("Database deletion error:", error);
    }
  }
  function hydrateDatabaseObjects(items) {
    const objectsMap = objectsMapRef.current;
    if (!objectsMap || !Array.isArray(items)) return;
    objectsMap.doc.transact(() => {
      items.forEach((item) => {
        const key = String(item.id);
        if (objectsMap.has(key)) return;
        let object = null;
        if (item.type === "sticky" || item.type === "text") {
          object = {
            id: item.id,
            kind: "note",
            type: item.type,
            text: item.text || "",
            x: item.x || 0,
            y: item.y || 0,
            color:
              item.color ||
              (item.type === "text" ? "#ffffff" : "#d9f7d9"),
            width: item.w || 200,
            height: item.h || 150,
          };
        }
        if (item.type === "shape") {
          object = {
            id: item.id,
            kind: "shape",
            type: item.text || "rect",
            x: item.x || 0,
            y: item.y || 0,
            width: item.w || 150,
            height: item.h || 100,
          };
        }
        if (item.type === "frame") {
          object = {
            id: item.id,
            kind: "frame",
            type: "frame",
            title: item.text || "Untitled Frame",
            text: item.text || "Untitled Frame",
            x: item.x || 0,
            y: item.y || 0,
            width: item.w || 400,
            height: item.h || 300,
            color: item.color || "rgba(81,70,216,0.06)",
          };
        }
        if (object) {
          objectsMap.set(key, object);
        }
      });
    });
    console.log("Database objects synchronized with Yjs");
  }
  useEffect(() => {
    if (!BOARD_ID) return;
    const ydoc = new Y.Doc();
    const provider = new WebsocketProvider(
      "ws://localhost:1234",
      BOARD_ID,
      ydoc
    );
    const objectsMap = ydoc.getMap("board-objects");
    ydocRef.current = ydoc;
    providerRef.current = provider;
    objectsMapRef.current = objectsMap;
    provider.on("status", (event) => {
      console.log("Yjs connection:", event.status);
    });
    const updateBoard = () => {
      const allObjects = Array.from(objectsMap.values());
      setNotes(
        allObjects.filter((obj) => obj.kind === "note")
      );
      setShapes(
        allObjects.filter((obj) => obj.kind === "shape")
      );
      setFrames(
        allObjects.filter((obj) => obj.kind === "frame")
      );
      setConnectors(
        allObjects.filter((obj) => obj.kind === "connector")
      );
    };
    objectsMap.observe(updateBoard);
    updateBoard();
    provider.on("sync", (isSynced) => {
      console.log("Yjs synchronized:", isSynced);
      if (isSynced && pendingDbObjectsRef.current) {
        const pendingObjects = pendingDbObjectsRef.current;
        pendingDbObjectsRef.current = null;
        hydrateDatabaseObjects(pendingObjects);
      }
    });
    return () => {
      objectsMap.unobserve(updateBoard);
      provider.destroy();
      ydoc.destroy();
      ydocRef.current = null;
      providerRef.current = null;
      objectsMapRef.current = null;
    };
  }, []);
  useEffect(() => {
    if (!BOARD_ID || !TOKEN) return;
    let cancelled = false;
    async function loadObjects() {
      try {
        const response = await fetch(
          `${API}/${BOARD_ID}/objects`,
           {
    method: "GET",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
    },
  }
        );
        if (!response.ok) {
          throw new Error("Failed to load saved objects");
        }
        const data = await response.json();
        if (cancelled) return;
        const items = Array.isArray(data)
          ? data
          : data.objects || [];
        console.log("Loaded from database:", items);
        if (providerRef.current?.synced) {
          hydrateDatabaseObjects(items);
        } else {
          pendingDbObjectsRef.current = items;
        }
      } catch (error) {
        console.error("Backend loading error:", error);
      }
    }
    loadObjects();
    return () => {
      cancelled = true;
    };
  }, [BOARD_ID, TOKEN]);
  async function addNote() {
    const newNote = {
      text: "Write your idea...",
      x: 150 + Math.random() * 200,
      y: 150 + Math.random() * 150,
      color: "#d9f7d9",
    };
    try {
      const data = await saveObjectToDatabase({
        type: "sticky",
        x: newNote.x,
        y: newNote.y,
        w: 200,
        h: 150,
        text: newNote.text,
      });
      newNote.id = data.id;
      const object = {
        ...newNote,
        kind: "note",
        type: "sticky",
        width: 200,
        height: 150,
      };
      if (objectsMapRef.current) {
        objectsMapRef.current.set(String(data.id), object);
      } else {
        setNotes((old) => [...old, object]);
      }
      setSelectedId(data.id);
      setSelectedShapeId(null);
      setSelectedConnectorId(null);
      setSelectedFrameId(null);
      setSelectedObjects([{ type: "note", id: data.id }]);
      console.log("Note saved:", data.id);
    } catch (error) {
      console.error("Note save error:", error);
      alert("Unable to save note. Check the backend.");
    }
  }
  async function addText() {
    const newText = {
      text: "Write Something..",
      x: 250,
      y: 250,
      color: "#ffffff",
    };
    try {
      const data = await saveObjectToDatabase({
        type: "text",
        text: newText.text,
        x: newText.x,
        y: newText.y,
        w: 200,
        h: 100,
      });
      newText.id = data.id;
      const object = {
        ...newText,
        kind: "note",
        type: "text",
        width: 200,
        height: 100,
      };
      if (objectsMapRef.current) {
        objectsMapRef.current.set(String(data.id), object);
      } else {
        setNotes((old) => [...old, object]);
      }
      setSelectedId(data.id);
      setSelectedShapeId(null);
      setSelectedConnectorId(null);
      setSelectedFrameId(null);
      setSelectedObjects([{ type: "note", id: data.id }]);
      console.log("Text saved and published to Yjs:", data.id);
    } catch (error) {
      console.error("Text save error:", error);
    }
  }
  function updateNote(id, text) {
    setNotes((oldNotes) =>
      oldNotes.map((note) =>
        String(note.id) === String(id)
          ? { ...note, text }
          : note
      )
    );
    const objectsMap = objectsMapRef.current;
    const key = String(id);
    if (objectsMap) {
      const existingNote =
        objectsMap.get(key) ||
        notes.find((note) => String(note.id) === String(id));
      if (existingNote) {
        objectsMap.set(key, {
          ...existingNote,
          text,
          kind: "note",
          type: existingNote.type || "sticky",
        });
      }
    }
  }
  async function saveNoteText(id, text) {
    try {
      await updateObjectInDatabase(id, { text });
      console.log("Note text saved:", id);
    } catch (error) {
      console.error("Note update error:", error);
    }
  }
  function startdrag(e, note) {
    startObjectDrag(e, "note", note);
  }
  function handledrag(e) {
    moveSelectedObjects(e);
  }
  function stopdrag() {
    stopGroupDrag();
  }
  function startObjectDrag(e, type, object) {
    e.preventDefault();
    e.stopPropagation();
    const currentItem = {
      type,
      id: object.id,
    };
    if (e.ctrlKey || e.shiftKey) {
      setSelectedObjects((old) => {
        const exists = old.some(
          (item) =>
            item.type === type &&
            String(item.id) === String(object.id)
        );
        if (exists) {
          return old.filter(
            (item) =>
              !(
                item.type === type &&
                String(item.id) === String(object.id)
              )
          );
        }
        return [...old, currentItem];
      });
      return;
    }
    const alreadySelected = selectedObjects.some(
      (item) =>
        item.type === type &&
        String(item.id) === String(object.id)
    );
    const items = alreadySelected
      ? selectedObjects
      : [currentItem];
    const dragItems = items
      .map((item) => {
        if (item.type === "note") {
          const obj = notes.find(
            (n) => String(n.id) === String(item.id)
          );
          return obj
            ? { ...item, x: obj.x, y: obj.y }
            : null;
        }
        if (item.type === "shape") {
          const obj = shapes.find(
            (s) => String(s.id) === String(item.id)
          );
          return obj
            ? { ...item, x: obj.x, y: obj.y }
            : null;
        }
        return null;
      })
      .filter(Boolean);
    setSelectedObjects(items);
    setSelectedId(type === "note" ? object.id : null);
    setSelectedShapeId(type === "shape" ? object.id : null);
    setSelectedConnectorId(null);
    setSelectedFrameId(null);
    groupDrag.current = {
      startX: e.clientX,
      startY: e.clientY,
      items: dragItems,
      dx: 0,
      dy: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveSelectedObjects(e) {
    if (!groupDrag.current) return;
    const drag = groupDrag.current;
    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;
    drag.dx = dx;
    drag.dy = dy;
    setNotes((oldNotes) =>
      oldNotes.map((note) => {
        const item = drag.items.find(
          (obj) =>
            obj.type === "note" &&
            String(obj.id) === String(note.id)
        );
        return item
          ? { ...note, x: item.x + dx, y: item.y + dy }
          : note;
      })
    );
    setShapes((oldShapes) =>
      oldShapes.map((shape) => {
        const item = drag.items.find(
          (obj) =>
            obj.type === "shape" &&
            String(obj.id) === String(shape.id)
        );
        return item
          ? { ...shape, x: item.x + dx, y: item.y + dy }
          : shape;
      })
    );
  }
  async function stopGroupDrag() {
    if (!groupDrag.current) return;
    const drag = groupDrag.current;
    const dx = drag.dx || 0;
    const dy = drag.dy || 0;
    groupDrag.current = null;
    if (dx === 0 && dy === 0) return;
    for (const item of drag.items) {
      const newX = item.x + dx;
      const newY = item.y + dy;
      const key = String(item.id);
      const objectsMap = objectsMapRef.current;
      if (objectsMap) {
        const existingObject = objectsMap.get(key);
        if (existingObject) {
          objectsMap.set(key, {
            ...existingObject,
            x: newX,
            y: newY,
          });
        }
      }
      try {
        await updateObjectInDatabase(item.id, {
          x: newX,
          y: newY,
        });
        console.log("Object position saved:", item.id);
      } catch (error) {
        console.error("Object position error:", error);
      }
    }
  }
  function startCanvasDrag(e) {
    if (connectorMode) return;
    if (
      e.target.closest(".sticky") ||
      e.target.closest(".border-shape") ||
      e.target.closest(".zoom-controls") ||
      e.target.closest(".frame-title") ||
      e.target.closest(".frame-resize-handle") ||
      e.target.closest(".resize-handle") ||
      e.target.closest("input") ||
      e.target.closest("textarea") ||
      e.target.closest(".connector-layer")
    ) {
      return;
    }
    canvasDrag.current = {
      startX: e.clientX,
      startY: e.clientY,
      canvasX: canvasPosition.x,
      canvasY: canvasPosition.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveCanvas(e) {
    if (!canvasDrag.current) return;
    const drag = canvasDrag.current;
    setCanvasPosition({
      x: drag.canvasX + (e.clientX - drag.startX),
      y: drag.canvasY + (e.clientY - drag.startY),
    });
  }
  function stopCanvasDrag() {
    canvasDrag.current = null;
  }
  function zoomin() {
    setZoom((oldZoom) => Math.min(oldZoom + 0.1, 2));
  }
  function zoomOut() {
    setZoom((oldZoom) => Math.max(oldZoom - 0.1, 0.5));
  }
  function resetZoom() {
    setZoom(1);
  }
  async function addShape() {
    const newShape = {
      type: shapeType,
      x: 200,
      y: 200,
      width: 150,
      height: 100,
    };
    try {
      const data = await saveObjectToDatabase({
        type: "shape",
        text: shapeType,
        x: newShape.x,
        y: newShape.y,
        w: newShape.width,
        h: newShape.height,
      });
      newShape.id = data.id;
      const object = {
        ...newShape,
        kind: "shape",
      };
      if (objectsMapRef.current) {
        objectsMapRef.current.set(String(data.id), object);
      } else {
        setShapes((old) => [...old, object]);
      }
      setSelectedShapeId(data.id);
      setSelectedId(null);
      setSelectedConnectorId(null);
      setSelectedFrameId(null);
      setSelectedObjects([{ type: "shape", id: data.id }]);
      console.log("Shape saved and published:", data.id);
    } catch (error) {
      console.error("Shape save error:", error);
    }
  }
  async function addFrame() {
    const newFrame = {
      x: 100,
      y: 100,
      width: 400,
      height: 300,
      title: "Untitled Frame",
      color: "rgba(81,70,216,0.06)",
    };
    try {
      const data = await saveObjectToDatabase({
        type: "frame",
        text: newFrame.title,
        x: newFrame.x,
        y: newFrame.y,
        w: newFrame.width,
        h: newFrame.height,
        color: newFrame.color,
      });
      newFrame.id = data.id;
      const object = {
        ...newFrame,
        text: newFrame.title,
        kind: "frame",
        type: "frame",
      };
      if (objectsMapRef.current) {
        objectsMapRef.current.set(String(data.id), object);
      } else {
        setFrames((old) => [...old, object]);
      }
      setSelectedFrameId(data.id);
      setSelectedId(null);
      setSelectedShapeId(null);
      setSelectedConnectorId(null);
      setSelectedObjects([]);
      console.log("Frame saved and published:", data.id);
    } catch (error) {
      console.error("Frame save error:", error);
    }
  }
  function startFrameDrag(e, frame) {
    if (
      e.target.closest(".frame-title") ||
      e.target.closest("input") ||
      e.target.closest(".frame-resize-handle")
    ) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    setSelectedFrameId(frame.id);
    setSelectedId(null);
    setSelectedShapeId(null);
    setSelectedConnectorId(null);
    setSelectedObjects([]);
    frameDrag.current = {
      id: frame.id,
      startX: e.clientX,
      startY: e.clientY,
      x: frame.x,
      y: frame.y,
      latest: {
        x: frame.x,
        y: frame.y,
      },
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveFrame(e) {
    if (!frameDrag.current) return;
    const drag = frameDrag.current;
    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;
    const x = drag.x + dx;
    const y = drag.y + dy;
    drag.latest = { x, y };
    setFrames((oldFrames) =>
      oldFrames.map((frame) =>
        String(frame.id) === String(drag.id)
          ? { ...frame, x, y }
          : frame
      )
    );
  }
  async function stopFrameDrag() {
    if (!frameDrag.current) return;
    const drag = frameDrag.current;
    const latest = drag.latest;
    frameDrag.current = null;
    const key = String(drag.id);
    const objectsMap = objectsMapRef.current;
    if (objectsMap) {
      const existingFrame = objectsMap.get(key);
      if (existingFrame) {
        objectsMap.set(key, {
          ...existingFrame,
          x: latest.x,
          y: latest.y,
        });
      }
    }
    try {
      await updateObjectInDatabase(drag.id, {
        x: latest.x,
        y: latest.y,
      });
      console.log("Frame position saved:", drag.id);
    } catch (error) {
      console.error("Frame position error:", error);
    }
  }
  function startFrameResize(e, frame, corner) {
    e.preventDefault();
    e.stopPropagation();
    setSelectedFrameId(frame.id);
    setSelectedId(null);
    setSelectedShapeId(null);
    setSelectedConnectorId(null);
    setSelectedObjects([]);
    frameResize.current = {
      id: frame.id,
      corner,
      startX: e.clientX,
      startY: e.clientY,
      x: frame.x,
      y: frame.y,
      width: frame.width,
      height: frame.height,
      latest: null,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function resizeFrame(e) {
    if (!frameResize.current) return;
    const drag = frameResize.current;
    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;
    let x = drag.x;
    let y = drag.y;
    let width = drag.width;
    let height = drag.height;
    if (drag.corner.includes("right")) {
      width = Math.max(150, drag.width + dx);
    }
    if (drag.corner.includes("bottom")) {
      height = Math.max(120, drag.height + dy);
    }
    if (drag.corner.includes("left")) {
      width = Math.max(150, drag.width - dx);
      x = drag.x + drag.width - width;
    }
    if (drag.corner.includes("top")) {
      height = Math.max(120, drag.height - dy);
      y = drag.y + drag.height - height;
    }
    drag.latest = {
      x,
      y,
      width,
      height,
    };
    setFrames((oldFrames) =>
      oldFrames.map((frame) =>
        String(frame.id) === String(drag.id)
          ? { ...frame, x, y, width, height }
          : frame
      )
    );
  }
  async function stopFrameResize() {
    if (!frameResize.current) return;
    const drag = frameResize.current;
    const latest = drag.latest;
    frameResize.current = null;
    if (!latest) return;
    const key = String(drag.id);
    const objectsMap = objectsMapRef.current;
    if (objectsMap) {
      const existingFrame = objectsMap.get(key);
      if (existingFrame) {
        objectsMap.set(key, {
          ...existingFrame,
          ...latest,
        });
      }
    }
    try {
      await updateObjectInDatabase(drag.id, {
        x: latest.x,
        y: latest.y,
        w: latest.width,
        h: latest.height,
      });
      console.log("Frame resize saved:", drag.id);
    } catch (error) {
      console.error("Frame resize error:", error);
    }
  }
  async function saveFrameTitle(id) {
    const newTitle = frameTitleInput.trim();
    if (!newTitle) {
      setEditingFrameId(null);
      return;
    }
    setFrames((oldFrames) =>
      oldFrames.map((frame) =>
        String(frame.id) === String(id)
          ? { ...frame, title: newTitle, text: newTitle }
          : frame
      )
    );
    const key = String(id);
    const objectsMap = objectsMapRef.current;
    if (objectsMap) {
      const existingFrame = objectsMap.get(key);
      if (existingFrame) {
        objectsMap.set(key, {
          ...existingFrame,
          title: newTitle,
          text: newTitle,
        });
      }
    }
    try {
      await updateObjectInDatabase(id, {
        text: newTitle,
      });
      console.log("Frame title saved:", id);
    } catch (error) {
      console.error("Frame title save error:", error);
    }
    setEditingFrameId(null);
  }
  async function updateFrameColor(id, newColor) {
    setFrames((oldFrames) =>
      oldFrames.map((frame) =>
        String(frame.id) === String(id)
          ? { ...frame, color: newColor }
          : frame
      )
    );
    const objectsMap = objectsMapRef.current;
    const key = String(id);
    if (objectsMap) {
      const existingFrame = objectsMap.get(key);
      if (existingFrame) {
        objectsMap.set(key, {
          ...existingFrame,
          color: newColor,
        });
      }
    }
    try {
      await updateObjectInDatabase(id, {
        color: newColor,
      });
      console.log("Frame color saved:", id);
    } catch (error) {
      console.error("Frame color save error:", error);
    }
  }
  function startShapeDrag(e, shape) {
    startObjectDrag(e, "shape", shape);
  }
  function moveShape(e) {
    moveSelectedObjects(e);
  }
  function stopShapeDrag() {
    stopGroupDrag();
  }
  function startShapeResize(e, shape, corner) {
    e.preventDefault();
    e.stopPropagation();
    shapeResize.current = {
      id: shape.id,
      corner,
      startX: e.clientX,
      startY: e.clientY,
      x: shape.x,
      y: shape.y,
      width: shape.width,
      height: shape.height,
      latest: null,
    };
    setSelectedShapeId(shape.id);
    setSelectedId(null);
    setSelectedConnectorId(null);
    setSelectedFrameId(null);
    setSelectedObjects([{ type: "shape", id: shape.id }]);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveShapeResize(e) {
    if (!shapeResize.current) return;
    const drag = shapeResize.current;
    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;
    let x = drag.x;
    let y = drag.y;
    let width = drag.width;
    let height = drag.height;
    if (drag.corner.includes("right")) {
      width = Math.max(30, drag.width + dx);
    }
    if (drag.corner.includes("bottom")) {
      height = Math.max(30, drag.height + dy);
    }
    if (drag.corner.includes("left")) {
      width = Math.max(30, drag.width - dx);
      x = drag.x + drag.width - width;
    }
    if (drag.corner.includes("top")) {
      height = Math.max(30, drag.height - dy);
      y = drag.y + drag.height - height;
    }
    drag.latest = {
      x,
      y,
      width,
      height,
    };
    setShapes((oldShapes) =>
      oldShapes.map((shape) =>
        String(shape.id) === String(drag.id)
          ? { ...shape, x, y, width, height }
          : shape
      )
    );
  }
  async function stopShapeResize() {
    if (!shapeResize.current) return;
    const drag = shapeResize.current;
    const latest = drag.latest;
    shapeResize.current = null;
    if (!latest) return;
    const key = String(drag.id);
    const objectsMap = objectsMapRef.current;
    if (objectsMap) {
      const existingShape = objectsMap.get(key);
      if (existingShape) {
        objectsMap.set(key, {
          ...existingShape,
          ...latest,
        });
      }
    }
    try {
      await updateObjectInDatabase(drag.id, {
        x: latest.x,
        y: latest.y,
        w: latest.width,
        h: latest.height,
      });
      console.log("Shape resize saved:", drag.id);
    } catch (error) {
      console.error("Shape resize error:", error);
    }
  }
  function startConnectorDrag(e, connector) {
    e.preventDefault();
    e.stopPropagation();
    setSelectedConnectorId(connector.id);
    setSelectedId(null);
    setSelectedShapeId(null);
    setSelectedFrameId(null);
    setSelectedObjects([]);
    connectorDrag.current = {
      id: connector.id,
      startX: e.clientX,
      startY: e.clientY,
      x1: connector.x1,
      y1: connector.y1,
      x2: connector.x2,
      y2: connector.y2,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveConnector(e) {
    if (!connectorDrag.current) return;
    const drag = connectorDrag.current;
    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;
    const updatedConnector = {
      id: drag.id,
      x1: drag.x1 + dx,
      y1: drag.y1 + dy,
      x2: drag.x2 + dx,
      y2: drag.y2 + dy,
      kind: "connector",
      type: "connector",
    };
    setConnectors((oldConnectors) =>
      oldConnectors.map((connector) =>
        String(connector.id) === String(drag.id)
          ? updatedConnector
          : connector
      )
    );
    if (objectsMapRef.current) {
      objectsMapRef.current.set(
        String(drag.id),
        updatedConnector
      );
    }
  }
  function stopConnectorDrag() {
    connectorDrag.current = null;
  }
  function handleCanvasClick(e) {
    if (!connectorMode) return;
    if (
      e.target.closest(".sticky") ||
      e.target.closest(".border-shape") ||
      e.target.closest(".frame-title") ||
      e.target.closest(".connector-layer line") ||
      e.target.closest(".zoom-controls") ||
      e.target.closest(".frame-resize-handle")
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x =
      (e.clientX - rect.left - canvasPosition.x) / zoom;
    const y =
      (e.clientY - rect.top - canvasPosition.y) / zoom;
    if (connectorStart === null) {
      setConnectorStart({ x, y });
      setConnectorPreview({ x, y });
      return;
    }
    const newConnector = {
      id: Date.now(),
      x1: connectorStart.x,
      y1: connectorStart.y,
      x2: x,
      y2: y,
      kind: "connector",
      type: "connector",
    };
    if (objectsMapRef.current) {
      objectsMapRef.current.set(
        String(newConnector.id),
        newConnector
      );
    } else {
      setConnectors((old) => [...old, newConnector]);
    }
    setSelectedConnectorId(newConnector.id);
    setSelectedId(null);
    setSelectedShapeId(null);
    setSelectedFrameId(null);
    setSelectedObjects([]);
    setConnectorStart(null);
    setConnectorPreview(null);
    setConnectorMode(false);
    console.log("Connector created:", newConnector.id);
  }
  function handleCanvasPointerMove(e) {
    if (connectorMode && connectorStart !== null) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x =
        (e.clientX - rect.left - canvasPosition.x) / zoom;
      const y =
        (e.clientY - rect.top - canvasPosition.y) / zoom;
      setConnectorPreview({ x, y });
    }
    moveCanvas(e);
  }
  async function deleteSelected() {
    const noteIds = new Set([
      ...selectedObjects
        .filter((item) => item.type === "note")
        .map((item) => String(item.id)),
      ...(selectedId !== null ? [String(selectedId)] : []),
    ]);
    const shapeIds = new Set([
      ...selectedObjects
        .filter((item) => item.type === "shape")
        .map((item) => String(item.id)),
      ...(selectedShapeId !== null
        ? [String(selectedShapeId)]
        : []),
    ]);
    const objectsMap = objectsMapRef.current;
    for (const id of noteIds) {
      await deleteNoteFromDatabase(id);
      if (objectsMap) {
        objectsMap.delete(id);
      }
    }
    for (const id of shapeIds) {
      await deleteNoteFromDatabase(id);
      if (objectsMap) {
        objectsMap.delete(id);
      }
    }
    if (selectedFrameId !== null) {
      await deleteNoteFromDatabase(selectedFrameId);
      if (objectsMap) {
        objectsMap.delete(String(selectedFrameId));
      }
    }
    if (selectedConnectorId !== null && objectsMap) {
      objectsMap.delete(String(selectedConnectorId));
    }
    setNotes((old) =>
      old.filter((item) => !noteIds.has(String(item.id)))
    );
    setShapes((old) =>
      old.filter((item) => !shapeIds.has(String(item.id)))
    );
    setFrames((old) =>
      old.filter(
        (item) =>
          String(item.id) !== String(selectedFrameId)
      )
    );
    setConnectors((old) =>
      old.filter(
        (item) =>
          String(item.id) !== String(selectedConnectorId)
      )
    );
    setSelectedObjects([]);
    setSelectedId(null);
    setSelectedShapeId(null);
    setSelectedConnectorId(null);
    setSelectedFrameId(null);
    console.log("Selected objects deleted");
  }
  function selectAllObjects() {
    const allObjects = [
      ...notes.map((note) => ({
        type: "note",
        id: note.id,
      })),
      ...shapes.map((shape) => ({
        type: "shape",
        id: shape.id,
      })),
    ];
    setSelectedObjects(allObjects);
    setSelectedId(null);
    setSelectedShapeId(null);
    setSelectedConnectorId(null);
    setSelectedFrameId(null);
  }
  function handleKeyDown(e) {
    const tagName = e.target.tagName;
    const isEditing =
      tagName === "TEXTAREA" ||
      tagName === "INPUT" ||
      e.target.isContentEditable;
    if (isEditing) return;
    if (e.ctrlKey && e.key.toLowerCase() === "a") {
      e.preventDefault();
      selectAllObjects();
      return;
    }
    const hasSelection =
      selectedId !== null ||
      selectedShapeId !== null ||
      selectedConnectorId !== null ||
      selectedFrameId !== null ||
      selectedObjects.length > 0;
    if (
      (e.key === "Delete" || e.key === "Backspace") &&
      hasSelection
    ) {
      e.preventDefault();
      deleteSelected();
    }
    if (e.key === "Escape" && connectorMode) {
      setConnectorMode(false);
      setConnectorStart(null);
      setConnectorPreview(null);
    }
  }
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    notes,
    shapes,
    selectedObjects,
    selectedId,
    selectedShapeId,
    selectedConnectorId,
    selectedFrameId,
    connectorMode,
  ]);
  return (
    <div className="app">
      <header className="header">
        <div className="logo">
          Mirro<span>.</span>
        </div>
        <div className="board-title">
          <h3>My WorkSpace</h3>
          <p>United Board</p>
        </div>
        <div className="header-title">
          <span className="online">.Live</span>
          <button
            className="share-btn"
            disabled
            title="Sharing is not implemented yet"
          >
            Share
          </button>
        </div>
      </header>
      <div className="main">
        <aside className="sidebar">
          <h3>Tools</h3>
          <button onClick={addNote}>
            +StickyNote
          </button>
          <button onClick={addFrame}>
            +Frame
          </button>
          <button onClick={() => setShapeType("rect")}>
            Rectangle
          </button>
          <button onClick={() => setShapeType("ellipse")}>
            Ellipse
          </button>
          <button onClick={addShape}>
            +AddShape
          </button>
          <button onClick={addText}>
            Text
          </button>
          <button
            onClick={() => {
              setConnectorMode(true);
              setConnectorStart(null);
              setConnectorPreview(null);
              setSelectedId(null);
              setSelectedShapeId(null);
              setSelectedFrameId(null);
              setSelectedConnectorId(null);
              setSelectedObjects([]);
            }}
          >
            Connector
          </button>
          <hr />
          <button
            onClick={deleteSelected}
            disabled={
              selectedId === null &&
              selectedShapeId === null &&
              selectedConnectorId === null &&
              selectedFrameId === null &&
              selectedObjects.length === 0
            }
          >
            Delete Selected
          </button>
        </aside>
        <section className="workspace">
          <div className="canvas-heading">
            <h2>United Board</h2>
            <span>
              {notes.length +
                shapes.length +
                frames.length +
                connectors.length}{" "}
              objects
            </span>
          </div>
          <div
            className="canvas"
            onClick={handleCanvasClick}
            onPointerDown={startCanvasDrag}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={stopCanvasDrag}
            onPointerCancel={stopCanvasDrag}
            style={{
              "--canvas-x": `${canvasPosition.x}px`,
              "--canvas-y": `${canvasPosition.y}px`,
            }}
          >
            <div
              className="canvas-content"
              style={{
                transform: `translate(${canvasPosition.x}px, ${canvasPosition.y}px) scale(${zoom})`,
                transformOrigin: "top left",
              }}
            >
              {}
              {frames.map((frame) => (
                <div
                  key={frame.id}
                  onPointerDown={(e) => startFrameDrag(e, frame)}
                  onPointerMove={moveFrame}
                  onPointerUp={stopFrameDrag}
                  onPointerCancel={stopFrameDrag}
                  style={{
                    position: "absolute",
                    left: frame.x,
                    top: frame.y,
                    width: frame.width,
                    height: frame.height,
                    border:
                      String(selectedFrameId) === String(frame.id)
                        ? "2px solid #e63946"
                        : "2px solid #5146d8",
                    borderRadius: "10px",
                    background:
                      frame.color || "rgba(81,70,216,0.06)",
                    zIndex: 0,
                    pointerEvents: "auto",
                  }}
                >
                  <div
                    className="frame-title"
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedFrameId(frame.id);
                      setFrameTitleInput(
                        frame.title || "Untitled Frame"
                      );
                      setEditingFrameId(frame.id);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFrameId(frame.id);
                      setSelectedId(null);
                      setSelectedShapeId(null);
                      setSelectedConnectorId(null);
                      setSelectedObjects([]);
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                    }}
                    style={{
                      padding: "10px",
                      color: "#5146d8",
                      fontWeight: "bold",
                      cursor: "text",
                      pointerEvents: "auto",
                    }}
                  >
                    {editingFrameId === frame.id ? (
                      <input
                        value={frameTitleInput}
                        onChange={(e) =>
                          setFrameTitleInput(e.target.value)
                        }
                        onBlur={() => saveFrameTitle(frame.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            saveFrameTitle(frame.id);
                          }
                          if (e.key === "Escape") {
                            setEditingFrameId(null);
                          }
                        }}
                        autoFocus
                        onPointerDown={(e) =>
                          e.stopPropagation()
                        }
                      />
                    ) : (
                      frame.title || "Untitled Frame"
                    )}
                  </div>
                  <input
                    type="color"
                    value={
                      frame.color?.startsWith("#")
                        ? frame.color
                        : "#5146d8"
                    }
                    title="Change frame color"
                    onChange={(e) =>
                      updateFrameColor(frame.id, e.target.value)
                    }
                    onPointerDown={(e) =>
                      e.stopPropagation()
                    }
                  />
                  <div
                    className="frame-resize-handle top-left"
                    onPointerDown={(e) =>
                      startFrameResize(e, frame, "top-left")
                    }
                    onPointerMove={resizeFrame}
                    onPointerUp={stopFrameResize}
                    onPointerCancel={stopFrameResize}
                  />
                  <div
                    className="frame-resize-handle top-right"
                    onPointerDown={(e) =>
                      startFrameResize(e, frame, "top-right")
                    }
                    onPointerMove={resizeFrame}
                    onPointerUp={stopFrameResize}
                    onPointerCancel={stopFrameResize}
                  />
                  <div
                    className="frame-resize-handle bottom-left"
                    onPointerDown={(e) =>
                      startFrameResize(e, frame, "bottom-left")
                    }
                    onPointerMove={resizeFrame}
                    onPointerUp={stopFrameResize}
                    onPointerCancel={stopFrameResize}
                  />
                  <div
                    className="frame-resize-handle bottom-right"
                    onPointerDown={(e) =>
                      startFrameResize(e, frame, "bottom-right")
                    }
                    onPointerMove={resizeFrame}
                    onPointerUp={stopFrameResize}
                    onPointerCancel={stopFrameResize}
                  />
                </div>
              ))}
              {}
              {notes.map((note) => (
                <div
                  key={note.id}
                  className={`sticky ${
                    selectedObjects.some(
                      (item) =>
                        item.type === "note" &&
                        String(item.id) === String(note.id)
                    ) ||
                    String(selectedId) === String(note.id)
                      ? "selected"
                      : ""
                  }`}
                  style={{
                    left: note.x,
                    top: note.y,
                    backgroundColor: note.color,
                  }}
                >
                  <div
                    className="drag-handle"
                    onPointerDown={(e) => startdrag(e, note)}
                    onPointerMove={handledrag}
                    onPointerUp={stopdrag}
                    onPointerCancel={stopdrag}
                  >
                    Drag note
                  </div>
                  <textarea
                    value={note.text}
                    onChange={(e) =>
                      updateNote(note.id, e.target.value)
                    }
                    onBlur={(e) =>
                      saveNoteText(note.id, e.target.value)
                    }
                    onPointerDown={(e) => e.stopPropagation()}
                    placeholder="Write your idea..."
                  />
                </div>
              ))}
              {}
              {shapes.map((shape) => {
                const isSelected = selectedObjects.some(
                  (item) =>
                    item.type === "shape" &&
                    String(item.id) === String(shape.id)
                );
                return (
                  <div
                    key={shape.id}
                    className={`border-shape ${shape.type} ${
                      isSelected ? "shape-selected" : ""
                    }`}
                    style={{
                      left: shape.x,
                      top: shape.y,
                      width: shape.width,
                      height: shape.height,
                    }}
                    onPointerDown={(e) =>
                      startShapeDrag(e, shape)
                    }
                    onPointerMove={moveShape}
                    onPointerUp={stopShapeDrag}
                    onPointerCancel={stopShapeDrag}
                  >
                    {isSelected && (
                      <>
                        <div
                          className="resize-handle top-left"
                          onPointerDown={(e) =>
                            startShapeResize(
                              e,
                              shape,
                              "top-left"
                            )
                          }
                          onPointerMove={moveShapeResize}
                          onPointerUp={stopShapeResize}
                          onPointerCancel={stopShapeResize}
                        />
                        <div
                          className="resize-handle top-right"
                          onPointerDown={(e) =>
                            startShapeResize(
                              e,
                              shape,
                              "top-right"
                            )
                          }
                          onPointerMove={moveShapeResize}
                          onPointerUp={stopShapeResize}
                          onPointerCancel={stopShapeResize}
                        />
                        <div
                          className="resize-handle bottom-left"
                          onPointerDown={(e) =>
                            startShapeResize(
                              e,
                              shape,
                              "bottom-left"
                            )
                          }
                          onPointerMove={moveShapeResize}
                          onPointerUp={stopShapeResize}
                          onPointerCancel={stopShapeResize}
                        />
                        <div
                          className="resize-handle bottom-right"
                          onPointerDown={(e) =>
                            startShapeResize(
                              e,
                              shape,
                              "bottom-right"
                            )
                          }
                          onPointerMove={moveShapeResize}
                          onPointerUp={stopShapeResize}
                          onPointerCancel={stopShapeResize}
                        />
                      </>
                    )}
                  </div>
                );
              })}
              {}
              <svg
                className="connector-layer"
                width="2000"
                height="2000"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  overflow: "visible",
                  pointerEvents: "none",
                }}
              >
                {connectors.map((connector) => (
                  <line
                    key={connector.id}
                    x1={connector.x1}
                    y1={connector.y1}
                    x2={connector.x2}
                    y2={connector.y2}
                    stroke={
                      String(selectedConnectorId) ===
                      String(connector.id)
                        ? "#e63946"
                        : "#5146d8"
                    }
                    strokeWidth="3"
                    style={{
                      pointerEvents: "stroke",
                      cursor: "move",
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedConnectorId(connector.id);
                      setSelectedId(null);
                      setSelectedShapeId(null);
                      setSelectedFrameId(null);
                      setSelectedObjects([]);
                      console.log(
                        "Selected connector:",
                        connector.id
                      );
                    }}
                    onPointerDown={(e) =>
                      startConnectorDrag(e, connector)
                    }
                    onPointerMove={moveConnector}
                    onPointerUp={stopConnectorDrag}
                    onPointerCancel={stopConnectorDrag}
                  />
                ))}
                {connectorStart !== null &&
                  connectorPreview !== null && (
                    <line
                      x1={connectorStart.x}
                      y1={connectorStart.y}
                      x2={connectorPreview.x}
                      y2={connectorPreview.y}
                      stroke="#e63946"
                      strokeWidth="3"
                      strokeDasharray="8 5"
                      pointerEvents="none"
                    />
                  )}
              </svg>
            </div>
            {}
            <div
              className="zoom-controls"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <button onClick={zoomOut}>-</button>
              <span>{Math.round(zoom * 100)}%</span>
              <button onClick={zoomin}>+</button>
              <button onClick={resetZoom}>Reset</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
export default App;
