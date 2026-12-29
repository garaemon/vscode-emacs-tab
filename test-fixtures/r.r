library(stats)

scores <- c(
  90,
  75,
  60
)

# Convert a score to a grade.
to_grade <- function(score) {
  usage <- "
        literal {
  literal it's
 literal"
  query <- '
        literal {
  literal "
 literal'
  if (score >= 80) {
    return("A")
  } else if (score >= 70) {
    return("B")
  } else {
    return("C")
  }
}

for (score in scores) {
  print(to_grade(score))
}

while (length(scores) > 1) {
  scores <- scores[-1]
}

result <- sapply(scores, function(score) {
  score * 2
})
