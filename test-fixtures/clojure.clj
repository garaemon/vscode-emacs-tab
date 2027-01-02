(ns sample.scores
  "Summarize scores."
  (:require [clojure.string :as string]
            [clojure.set :as set]))

(def limits
  {:low 10
   :high [90
          100]})

(defprotocol Summary
  (summarize [this]))

(defrecord Scores [title values]
  Summary
  (summarize [this]
    ;; The title comes first.
    (string/join "\n"
                 (cons title
                       (map str values)))))

(defn high?
  [score]
  (let [{:keys [high]} limits
        smallest (apply min
                        high)]
    (cond
      (nil? score) false
      :else (<= smallest
                score))))

(defn print-high [scores]
  (doseq [score scores
          :when (high? score)]
    (when-not (zero? score)
      (println "Scores (
  literal [" score)))
  (->> scores
       (filter high?)
       (map (fn [score]
              (* 2 score)))
       (reduce +)))
