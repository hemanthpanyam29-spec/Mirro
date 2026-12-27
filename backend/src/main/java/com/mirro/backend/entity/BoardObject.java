
package com.mirro.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class BoardObject {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String boardId;
    private String type;

    private double x;
    private double y;
    private double w;
    private double h;

    private Double x1;
    private Double y1;
    private Double x2;
    private Double y2;

    @Column(length = 5000)
    private String text;

    private String color;

    public BoardObject() {}

    public Long getId() { return id; }

    public String getBoardId() { return boardId; }
    public void setBoardId(String boardId) { this.boardId = boardId; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public double getX() { return x; }
    public void setX(double x) { this.x = x; }

    public double getY() { return y; }
    public void setY(double y) { this.y = y; }

    public double getW() { return w; }
    public void setW(double w) { this.w = w; }

    public double getH() { return h; }
    public void setH(double h) { this.h = h; }

    public Double getX1() { return x1; }
    public void setX1(Double x1) { this.x1 = x1; }

    public Double getY1() { return y1; }
    public void setY1(Double y1) { this.y1 = y1; }

    public Double getX2() { return x2; }
    public void setX2(Double x2) { this.x2 = x2; }

    public Double getY2() { return y2; }
    public void setY2(Double y2) { this.y2 = y2; }

    public String getText() { return text; }
    public void setText(String text) { this.text = text; }

    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
}
