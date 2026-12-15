#[doc(hidden)]
pub mod commands;
mod desktop;
#[doc(hidden)]
pub mod service;

pub use desktop::run;
