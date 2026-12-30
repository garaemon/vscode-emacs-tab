#include <memory>
#include <string>
#include <vector>

struct Point {
    double x = 0;
    double y = 0;
};

template <typename T>
class Registry {
    std::vector<std::unique_ptr<T>> items_;

    void add(std::unique_ptr<T> item) {
        items_.push_back(std::move(item));
    }

    template <typename Visitor>
    void visit(Visitor visitor) const {
        for (const auto& item : items_) {
            visitor(*item);
        }
    }
};

enum class Color {
    Red,
    Green,
};

/**
 * Describe the position of the point.
 */
std::string describe(const Point& point) {
    try {
        if (point.x > 0) {
            return "right";
        } else if (point.x < 0) {
            return "left";
        } else {
            return "center";
        }
    } catch (const std::exception& error) {
        return error.what();
    }
}

int main() {
    const std::string usage = R"(
        literal {
  literal it's
 literal ")";
    const std::string query = R"sql(
        literal {
  literal it's
 literal )" )sql";
    const std::vector<int> values = {
        1,
        2,
    };
    const auto twice = [](int value) {
        return value * 2;
    };
    const int sum = twice(values[0]) + twice(
        values[1]);
    return sum;
}

// Control statements without braces.
int sumUntil(int limit) {
    int total = 0;
    for (int i = 0; i < limit; i++)
        if (i > 2)
            total += i;
        else if (i > 1)
            total--;
        else
            total++;
#ifdef DEBUG
    if (total < 0) {
#  ifdef VERBOSE
        total = 0;
#  endif
    }
#endif
    while (total > 9)
        total--;
    if (total > 5)
    {
        total = 5;
    }
    return total;
}

// Statements in several lines.
int countDown(int limit) {
    switch (limit) {
        case 1:
        case 2: {
            limit += 1;
            break;
        }
        default:
            if (limit > 1 &&
                limit < 9)
                limit -= 1;
            break;
    }
    int sum = limit +
        1;
    return sum;
}

namespace shapes {

class Circle : public Point {
public:
    explicit Circle(double radius)
        : radius_(radius) {
    }

private:
    double radius_;
};

}
