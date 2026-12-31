import 'dart:async';

class Counter {
  Counter(this.limit);

  final int limit;
  int _value = 0;

  bool increment() {
    if (_value >= limit) {
      return false;
    }
    _value++;
    return true;
  }
}

Future<void> main() async {
  final counter = Counter(2);
  final usage = """
        literal {
  literal it's
 literal""";
  final query = '''
        literal {
  literal it's
 literal''';
  final names = [
    'one',
    'two',
  ];

  // Stop when the counter reaches the limit.
  while (counter.increment()) {
    print('tick');
  }
  for (final name in names) {
    await Future.delayed(
      const Duration(milliseconds: 10),
    );
    print(name);
  }
  names.forEach((name) {
    print(name);
  });
}

enum Level {
  low,
  high,
}

String describe(Level level, {
  int count = 0,
  String name = '',
}) {
  switch (level) {
    case Level.low:
      if (count > 1) {
        return 'low';
      }
      break;
    default:
      break;
  }
  if (count > 1 &&
      name.isEmpty) {
    return 'many';
  }
  final buffer = StringBuffer()
    ..write('${count > 1 ? '}' : name}')
    ..write(r'\');
  final label = switch (level) {
    Level.low => 'low',
    Level.high => 'high',
  };
  return [buffer, label]
      .map((value) => '$value')
      .join();
}

// Control statements without braces.
int sumUntil(int limit) {
  var total = 0;
  for (int i = 0; i < limit; i++)
    if (i > 2)
      total += i;
    else if (i > 1)
      total--;
    else
      total++;
  while (total > 9)
    total--;
  if (total > 5)
  {
    total = 5;
  }
  return total;
}
