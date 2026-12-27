package com.mirro.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.mirro.backend.entity.BoardObject;

public interface BoardObjectRepository extends JpaRepository<BoardObject, Long> {
List<BoardObject>findByBoardId(String boardId);
}