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

enum Kind {
    case round, square
    case other(String)
}

func name(_ kind: Kind, size: Int?,
    count: Int) -> String {
    switch kind {
    case .round:
        guard let size = size else {
            return "round"
        }
        return "round \(size > 1 ? "}" : "(")"
    case .square where count > 1:
        break
    case .other(let name):
        return name
    @unknown default:
        break
    }
    if let size = size,
        size > 1 {
        return "large"
    }
    return [1, 2]
        .map { String($0) }
        .joined()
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
