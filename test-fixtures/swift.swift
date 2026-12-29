import Foundation

protocol Shape {
    var area: Double { get }
}

struct Circle: Shape {
    let radius: Double

    var area: Double {
        return Double.pi * radius * radius
    }
}

// Describe the shape by its area.
func describe(_ shape: Shape) -> String {
    let usage = """
        literal {
  literal it's
 literal"""
    guard shape.area > 0 else {
        return "empty"
    }
    if shape.area > 100 {
        return "large"
    } else {
        return "small"
    }
}

let shapes: [Shape] = [
    Circle(radius: 1),
    Circle(radius: 10),
]
for shape in shapes {
    print(
        describe(shape)
    )
}
shapes.forEach {
    print($0.area)
}
shapes.forEach { shape in
    print(shape.area)
}
let areas = shapes.map({ (shape: Shape) -> Double in
    return shape.area
})
shapes.forEach { _ in
}
