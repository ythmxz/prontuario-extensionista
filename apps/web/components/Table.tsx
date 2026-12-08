import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table as UiTable,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";

export default function Table() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Últimos Pacientes</CardTitle>
      </CardHeader>
      <CardContent>
        <UiTable>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium">Maria Oliveira</TableCell>
              <TableCell className="text-right text-muted-foreground">
                28 anos
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">João Santos</TableCell>
              <TableCell className="text-right text-muted-foreground">
                35 anos
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Ana Costa</TableCell>
              <TableCell className="text-right text-muted-foreground">
                42 anos
              </TableCell>
            </TableRow>
          </TableBody>
        </UiTable>
      </CardContent>
    </Card>
  );
}
