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
