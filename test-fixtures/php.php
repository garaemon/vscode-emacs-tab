<?php

namespace App;

interface Shape
{
    public function area(): float;
}

final class Square implements Shape
{
    private float $side;

    public function __construct(float $side)
    {
        $this->side = $side;
    }

    public function area(): float
    {
        return $this->side ** 2;
    }
}

function usage(): string
{
    $query = "
        literal {
  literal it's
 literal";
    $name = '
        literal {
  literal "
 literal';
    return $query . $name . <<<LITERAL
        literal {
  literal it's
      LITERAL;
}

$shapes = [
    new Square(1),
    new Square(2),
];

/**
 * Print the area of each shape.
 */
foreach ($shapes as $shape) {
    if ($shape->area() > 1) {
        echo $shape->area(), "\n";
    } else {
        echo "small\n";
    }
}

$total = array_reduce($shapes, function ($sum, $shape) {
    return $sum + $shape->area();
}, 0);
