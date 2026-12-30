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

function describe(Shape $shape, string $name,
    int $count = 0): string
{
    switch ($name) {
        case 'square':
            if ($count > 1 &&
                $shape->area() > 1) {
                return 'large';
            }
            break;
        case 'circle': # It's round.
        default:
            break;
    }
    $size = match (true) {
        $count > 1 => 'many',
        default => 'one',
    };
    if ($count > 2):
        $size = 'more';
    elseif ($count > 1):
        $size = 'two';
    else:
        $size .= '';
    endif;
    return $shape
        ->rename(implode(',', array_filter([$size, $name])))
        ->toString();
}

// Control statements without braces.
function sum_until(int $limit): int
{
    $total = 0;
    for ($i = 0; $i < $limit; $i++)
        if ($i > 2)
            $total += $i;
        else if ($i > 1)
            $total--;
        else
            $total++;
    while ($total > 9)
        $total--;
    if ($total > 5)
    {
        $total = 5;
    }
    return $total;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title><?= $title ?></title>
</head>
<body>
    <!-- Don't treat this quote as a string. -->
    <ul class="shapes">
        <?php foreach ($shapes as $shape) { ?>
            <li>
                <?= $shape->area() ?>
                <br>
            </li>
        <?php } ?>
    </ul>
    <?php
    if ($total > 1) {
        echo $total;
    }
    ?>
    <p>Total</p>
    <?php if ($total > 2): ?>
        <p>Large</p>
    <?php elseif ($total > 1): ?>
        <p>Medium</p>
    <?php else: ?>
        <p>Small</p>
    <?php endif; ?>
    <?php if ($total > 3) { ?>
        <p>Many</p>
    <?php } else { ?>
        <p>Few</p>
    <?php } ?>
    <?php
    foreach ($shapes as $shape) {
        ?>
        <hr>
        <?php
        echo $shape->area();
    }
    ?>
</body>
</html>
