class Greeter {
    String name

    String greet() {
        def usage = """
        literal {
  literal it's
 literal"""
        def query = '''
        literal {
  literal it's
 literal'''
        if (name) {
            return "Hello, ${name}"
        } else {
            return 'Hello'
        }
    }
}

def settings = [
    debug: true,
    level: 3,
]

// Repeat the greeting for each level.
for (int i = 0; i < settings.level; i++) {
    println new Greeter(name: 'World').greet()
}

try {
    new File('missing.txt').text
} catch (FileNotFoundException error) {
    println error.message
} finally {
    println 'done'
}
