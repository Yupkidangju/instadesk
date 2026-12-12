export interface TerminalController {
  tileId: string;
  sendInput: (data: string) => boolean | Promise<boolean>;
  focus: () => void;
  clear: () => void;
  reconnect: () => void;
}

class TerminalRegistry {
  private controllers = new Map<string, TerminalController>();

  register(controller: TerminalController): () => void {
    this.controllers.set(controller.tileId, controller);
    return () => {
      if (this.controllers.get(controller.tileId) === controller) {
        this.controllers.delete(controller.tileId);
      }
    };
  }

  has(tileId: string): boolean {
    return this.controllers.has(tileId);
  }

  async sendToTile(tileId: string, data: string): Promise<boolean> {
    try {
      return await this.controllers.get(tileId)?.sendInput(data) ?? false;
    } catch {
      return false;
    }
  }

  async sendToTiles(tileIds: Iterable<string>, data: string): Promise<number> {
    const results = await Promise.all([...new Set(tileIds)].map(id => this.sendToTile(id, data)));
    return results.filter(Boolean).length;
  }

  mirrorInput(sourceTileId: string, data: string, syncedTileIds: Iterable<string>) {
    return this.sendToTiles([...syncedTileIds].filter(id => id !== sourceTileId), data);
  }

  focusTile(tileId: string): boolean {
    const controller = this.controllers.get(tileId);
    if (!controller) return false;
    controller.focus();
    return true;
  }

  clearTile(id: string): void { this.controllers.get(id)?.clear(); }

  reconnectTile(id: string): void { this.controllers.get(id)?.reconnect(); }

  clearAll(): void {
    for (const controller of this.controllers.values()) {
      controller.clear();
    }
  }

  reconnectAll(): void {
    for (const controller of this.controllers.values()) {
      controller.reconnect();
    }
  }
}

export const terminalRegistry = new TerminalRegistry();
