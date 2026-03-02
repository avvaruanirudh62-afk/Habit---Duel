declare module "pg" {
  export type QueryResult<T = any> = {
    rows: T[];
    rowCount: number | null;
  };

  export class Pool {
    constructor(config?: any);
    connect(): Promise<any>;
    query<T = any>(text: string, values?: any[]): Promise<QueryResult<T>>;
    end(): Promise<void>;
  }
}
