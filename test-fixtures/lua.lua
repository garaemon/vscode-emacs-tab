local Queue = {}
Queue.__index = Queue

function Queue.new()
  local self = {
    items = {},
    size = 0,
  }
  return setmetatable(self, Queue)
end

function Queue:push(item)
  local usage = [[
        literal {
  literal it's
 literal]]
  local query = [==[
        literal {
  literal it's
 literal ]] ]==]
  if item == nil then
    error("item is nil")
  elseif self.size > 10 then
    return false
  else
    self.size = self.size + 1
  end
  self.items[self.size] = item
  return true
end

-- Print the items in order.
local queue = Queue.new()
for i = 1, 3 do
  queue:push(i)
end
while queue.size > 0 do
  print(queue.items[queue.size])
  queue.size = queue.size - 1
end
repeat
  queue:push(0)
until queue.size > 2
