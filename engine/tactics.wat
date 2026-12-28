(module
  (func (export "inside_circle") (param f64 f64 f64 f64 f64) (result i32)
    local.get 0 local.get 2 f64.sub
    local.get 0 local.get 2 f64.sub f64.mul
    local.get 1 local.get 3 f64.sub
    local.get 1 local.get 3 f64.sub f64.mul
    f64.add
    local.get 4 local.get 4 f64.mul
    f64.lt
  )
  (func (export "advance_capture") (param f64 f64 f64 f64) (result f64)
    local.get 0 local.get 3 local.get 1 f64.mul local.get 2 f64.mul f64.add
    f64.const -100 f64.max f64.const 100 f64.min
  )
)
