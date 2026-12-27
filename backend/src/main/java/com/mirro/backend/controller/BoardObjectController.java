
package com.mirro.backend.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.mirro.backend.entity.BoardObject;
import com.mirro.backend.repository.BoardObjectRepository;
import com.mirro.backend.service.EvaluationSessionService;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class BoardObjectController {

    private final BoardObjectRepository repository;
    private final EvaluationSessionService sessionService;

    public BoardObjectController(
            BoardObjectRepository repository,
            EvaluationSessionService sessionService) {

        this.repository = repository;
        this.sessionService = sessionService;
    }

    @PostMapping("/eval/session")
    public Map<String, String> createEvaluationSession() {
        return sessionService.createSession();
    }

    @GetMapping("/boards/{boardId}/objects")
    public Map<String, Object> getObjects(
            @PathVariable String boardId) {

        return Map.of(
            "objects",
            repository.findByBoardId(boardId)
        );
    }

    @PostMapping("/boards/{boardId}/objects")
    public Map<String, Long> addObject(
            @PathVariable String boardId,
            @RequestBody BoardObject object) {

        object.setBoardId(boardId);

        BoardObject saved = repository.save(object);

        return Map.of("id", saved.getId());
    }

    @PatchMapping("/boards/{boardId}/objects/{id}")
    public ResponseEntity<BoardObject> updateObject(
            @PathVariable String boardId,
            @PathVariable Long id,
            @RequestBody Map<String, Object> updates) {

        return repository.findById(id)
                .filter(object ->
                    boardId.equals(object.getBoardId()))
                .map(object -> {

                    if (updates.containsKey("x"))
                        object.setX(((Number) updates.get("x")).doubleValue());

                    if (updates.containsKey("y"))
                        object.setY(((Number) updates.get("y")).doubleValue());

                    if (updates.containsKey("w"))
                        object.setW(((Number) updates.get("w")).doubleValue());

                    if (updates.containsKey("h"))
                        object.setH(((Number) updates.get("h")).doubleValue());

                    if (updates.containsKey("x1"))
                        object.setX1(((Number) updates.get("x1")).doubleValue());

                    if (updates.containsKey("y1"))
                        object.setY1(((Number) updates.get("y1")).doubleValue());

                    if (updates.containsKey("x2"))
                        object.setX2(((Number) updates.get("x2")).doubleValue());

                    if (updates.containsKey("y2"))
                        object.setY2(((Number) updates.get("y2")).doubleValue());

                    if (updates.containsKey("text"))
                        object.setText((String) updates.get("text"));

                    if (updates.containsKey("type"))
                        object.setType((String) updates.get("type"));

                    if (updates.containsKey("color"))
                        object.setColor((String) updates.get("color"));

                    return ResponseEntity.ok(repository.save(object));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/boards/{boardId}/objects/{id}")
    public ResponseEntity<Void> deleteObject(
            @PathVariable String boardId,
            @PathVariable Long id) {

        return repository.findById(id)
                .filter(object ->
                    boardId.equals(object.getBoardId()))
                .map(object -> {
                    repository.delete(object);
                    return ResponseEntity.noContent().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
