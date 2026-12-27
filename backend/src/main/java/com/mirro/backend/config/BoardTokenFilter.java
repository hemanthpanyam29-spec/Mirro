
package com.mirro.backend.config;

import java.io.IOException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.web.filter.OncePerRequestFilter;

import com.mirro.backend.service.EvaluationSessionService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class BoardTokenFilter extends OncePerRequestFilter {

    private static final Pattern BOARD_OBJECTS =
            Pattern.compile("^/api/boards/([^/]+)/objects(?:/[^/]+)?/?$");

    private final EvaluationSessionService sessionService;

    public BoardTokenFilter(EvaluationSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {

        String path = request.getServletPath();

        return request.getMethod().equalsIgnoreCase("OPTIONS")
                || path.equals("/api/eval/session")
                || !BOARD_OBJECTS.matcher(path).matches();
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        Matcher matcher =
                BOARD_OBJECTS.matcher(request.getServletPath());

        if (!matcher.matches()) {
            filterChain.doFilter(request, response);
            return;
        }

        String boardId = matcher.group(1);

        String authorization = request.getHeader("Authorization");

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {

            response.sendError(
                    HttpStatus.UNAUTHORIZED.value(),
                    "Bearer token required"
            );
            return;
        }

        String token = authorization.substring(7).trim();

        if (!sessionService.canRead(token, boardId)) {

            response.sendError(
                    HttpStatus.UNAUTHORIZED.value(),
                    "Invalid token or token does not belong to this board"
            );
            return;
        }

        String method = request.getMethod();

        boolean writeRequest =
                method.equalsIgnoreCase("POST")
                || method.equalsIgnoreCase("PATCH")
                || method.equalsIgnoreCase("PUT")
                || method.equalsIgnoreCase("DELETE");

        if (writeRequest && !sessionService.canWrite(token, boardId)) {

            response.sendError(
                    HttpStatus.FORBIDDEN.value(),
                    "Your role does not have permission to modify this board"
            );
            return;
        }

        filterChain.doFilter(request, response);
    }
}
