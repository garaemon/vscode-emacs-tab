require 'json'

module Inventory
  class Item
    attr_reader :name, :count

    def initialize(name, count)
      @name = name
      @count = count
    end

    def status
      puts <<~LITERAL
        literal {
  literal it's
      LITERAL
      if count > 10
        :plenty
      elsif count.positive?
        :few
      else
        :none
      end
    end
  end
end

items = [
  Inventory::Item.new('apple', 3),
  Inventory::Item.new('pear', 0),
]

# Print the status of each item.
items.each do |item|
  puts item.status
end

begin
  JSON.parse('{')
rescue JSON::ParserError => e
  puts e.message
ensure
  puts 'done'
end

unless items.empty?
  items.map { |item| item.name }
end

while items.any?
  items.pop
end
