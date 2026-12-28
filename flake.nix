{
  description = "A Nix-flake-based JavaScript development environment";
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs?ref=nixos-unstable";
  };
  outputs =
    { self, nixpkgs }:
    let
      system = "x86_64-linux";
      pkgs = import nixpkgs {
        inherit system;
        # Allow only MongoDB (SSPL-1.0) without requiring global unfree config.
        # config.allowUnfreePredicate = pkg: builtins.elem (nixpkgs.lib.getName pkg) [ "mongodb" ];
      };
    in
    {
      devShells.${system}.default = pkgs.mkShell {
        packages = [
          pkgs.nodejs
          pkgs.yarn
          pkgs.pnpm
          pkgs.typescript
          pkgs.eslint
          pkgs.prettier
          pkgs.typescript-language-server
          # Skills CLI for managing project-level agent skills
          pkgs.skills
          # # Native build toolchain for bcrypt (node-gyp)
          # pkgs.python3
          # pkgs.gnumake
          # pkgs.gcc
          # # Local MongoDB server and interactive shell
          # pkgs.mongodb
          # pkgs.mongosh
        ];
      };
    };
}
