module Shapes

struct Circle
    radius::Float64
end

function area(circle::Circle)
    return pi * circle.radius^2
end

# Classify the circle by its area.
function classify(circle)
    usage = """
        literal {
  literal it's
 literal"""
    if area(circle) > 100
        return "large"
    elseif area(circle) > 10
        return "medium"
    else
        return "small"
    end
end

for radius in [1.0, 2.0, 10.0]
    println(classify(Circle(radius)))
end

while true
    break
end

try
    error("failed")
catch exception
    println(exception)
finally
    println("done")
end

end
