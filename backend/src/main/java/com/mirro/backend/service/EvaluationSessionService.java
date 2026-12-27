
package com.mirro.backend.service;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

@Service
public class EvaluationSessionService {

    private final SecureRandom random = new SecureRandom();

    private final Map<String, SessionUser> tokens =
            new ConcurrentHashMap<>();

    public Map<String, String> createSession() {

        String boardId = UUID.randomUUID().toString();

        String ownerToken = generateToken();
        String editorToken = generateToken();
        String commenterToken = generateToken();
        String viewerToken = generateToken();

        tokens.put(ownerToken, new SessionUser(boardId, "owner"));
        tokens.put(editorToken, new SessionUser(boardId, "editor"));
        tokens.put(commenterToken, new SessionUser(boardId, "commenter"));
        tokens.put(viewerToken, new SessionUser(boardId, "viewer"));

        return Map.of(
            "board_id", boardId,
            "owner_token", ownerToken,
            "editor_token", editorToken,
            "commenter_token", commenterToken,
            "viewer_token", viewerToken
        );
    }

    public boolean canRead(String token, String boardId) {

        SessionUser user = tokens.get(token);

        return user != null && user.boardId().equals(boardId);
    }

    public boolean canWrite(String token, String boardId) {

        SessionUser user = tokens.get(token);

        if (user == null || !user.boardId().equals(boardId)) {
            return false;
        }

        return user.role().equals("owner")
                || user.role().equals("editor");
    }

    private String generateToken() {

        byte[] bytes = new byte[32];
        random.nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }

    private record SessionUser(String boardId, String role) {}
}
